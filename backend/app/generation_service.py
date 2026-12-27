"""Job creation, queueing, dispatch to n8n and stale-job handling (the database side of Phase 2).

Dispatch, concurrency, and stale-job handling follow the project generation workflow policy:
- Accepting a request and running it are separate: the request creates a `queued` job; dispatch_pending() starts jobs
  while fewer than GENERATION_MAX_CONCURRENT are running in n8n.
- One active job per user, one active job per story, a daily cap per user.
- A queued job is claimed with a conditional UPDATE, so two dispatchers can never start the same job twice.
"""
import logging
import threading
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from .database import SessionLocal
from .generation_dispatch import DispatchResult, build_job_payload, post_job
from .generation_models import JOB_ACTIVE, GenerationJob
from .generation_policy import defer_stale_video, render_resume_deadline, stale_reason
from .generation_security import make_job_token
from .generation_settings import gen_settings
from .log_safety import redact
from .models import Story, User, utcnow
from .routers.auth import api_error

log = logging.getLogger("storyspark.generation")

ACTIVE_JOB_STATES = ("queued", "dispatched", "running")
_dispatch_lock = threading.Lock()  # one dispatcher at a time inside this process


def _aware(dt: datetime | None) -> datetime | None:
    if dt is not None and dt.tzinfo is None:  # SQLite returns naive values; PostgreSQL returns aware ones
        return dt.replace(tzinfo=timezone.utc)
    return dt


def fail_job(db: Session, job: GenerationJob, *, stage: str | None, code: str, message: str, retryable: bool) -> None:
    """Mark a job and its story failed. The caller commits."""
    now = utcnow()
    job.status = "failed"
    job.finished_at = now
    job.last_heartbeat_at = now
    job.error_stage = stage or job.current_stage
    job.error_code = code[:40]
    job.error_message = (redact(message) or "Story generation failed.")[:300]
    job.retryable = retryable
    story = db.get(Story, job.story_id)
    if story:
        story.status = "failed"
        story.updated_at = now


def request_generation(db: Session, user: User, story_id: uuid.UUID) -> tuple[GenerationJob, bool]:
    """Create a queued job for one of the user's stories. Returns (job, created).
    If the story already has an active job, that job is returned with created=False (double clicks are harmless)."""
    # Lock the story row so two simultaneous requests cannot both create a job.
    story = db.scalar(select(Story).where(Story.id == story_id, Story.user_id == user.id, Story.language == "en").with_for_update())
    if story is None:
        raise api_error(404, "not_found", "Story not found.")

    existing = db.scalar(
        select(GenerationJob)
        .where(GenerationJob.story_id == story.id, GenerationJob.status.in_(ACTIVE_JOB_STATES))
        .order_by(GenerationJob.created_at.desc())
        .limit(1)
    )
    if existing:
        return existing, False
    if story.status == "completed":
        raise api_error(409, "already_generated", "This story has already been generated.")
    from .config import settings
    if settings.cloud_library:
        from .worker_bridge import ready
        if not ready():
            raise api_error(503,"generation_offline","The generation engine is offline. Your saved stories and draft are still available.")
    elif not gen_settings.dispatch_configured:
        raise api_error(503, "generation_not_configured", "Story generation isn't set up on the server yet.")

    busy = db.scalar(
        select(func.count()).select_from(GenerationJob).where(
            GenerationJob.user_id == user.id, GenerationJob.status.in_(ACTIVE_JOB_STATES)
        )
    ) or 0
    if busy:
        raise api_error(409, "generation_active", "Another of your stories is being generated. Please wait until it finishes.")
    recent = db.scalar(
        select(func.count()).select_from(GenerationJob).where(
            GenerationJob.user_id == user.id, GenerationJob.created_at >= utcnow() - timedelta(hours=24)
        )
    ) or 0
    if recent >= gen_settings.generation_max_per_day:
        raise api_error(429, "daily_limit", "You've reached today's story generation limit. Please try again tomorrow.")

    now = utcnow()
    job = GenerationJob(
        story_id=story.id,
        user_id=user.id,
        status="queued",
        attempt=1,
        stage_state={},
        input_snapshot={  # exactly what n8n will receive (besides ids and the callback token)
            "title": story.title,
            "topic": story.topic,
            "age_group": story.age_group,
            "learning_objectives": list(story.learning_objectives or []),
            "notes": story.notes,
        },
    )
    db.add(job)
    story.status = "queued"
    story.updated_at = now
    db.commit()
    log.info("generation job %s queued for story %s", job.id, story.id)
    return job, True


def _claim_next() -> tuple[uuid.UUID, dict] | None:
    with SessionLocal() as db:
        active = db.scalar(select(func.count()).select_from(GenerationJob).where(GenerationJob.status.in_(JOB_ACTIVE))) or 0
        if active >= gen_settings.generation_max_concurrent:
            return None
        job = db.scalar(select(GenerationJob).where(GenerationJob.status == "queued").order_by(GenerationJob.created_at.asc()).limit(1))
        if job is None:
            return None
        now = utcnow()
        claimed = db.execute(
            update(GenerationJob)
            .where(GenerationJob.id == job.id, GenerationJob.status == "queued")
            .values(status="dispatched", dispatched_at=now, last_heartbeat_at=now)
        )
        if claimed.rowcount != 1:  # another dispatcher took it
            db.rollback()
            return None
        story = db.get(Story, job.story_id)
        snap = job.input_snapshot or {}
        from .lesson_quality import guided_notes
        payload = build_job_payload(
            job_id=job.id, story_id=job.story_id, attempt=job.attempt,
            title=snap.get("title") or (story.title if story else ""),
            topic=snap.get("topic") or (story.topic if story else ""),
            age_group=snap.get("age_group") or (story.age_group if story else ""),
            learning_objectives=snap.get("learning_objectives") or [],
            notes=guided_notes(snap.get("notes")),
            callback_base_url=gen_settings.n8n_callback_base_url,
            token=make_job_token(gen_settings.n8n_callback_secret, job.id, job.attempt),
        )
        db.commit()
        return job.id, payload


def _record_dispatch_failure(job_id: uuid.UUID, result: DispatchResult) -> None:
    with SessionLocal() as db:
        job = db.get(GenerationJob, job_id)
        if job is not None and job.status == "dispatched":
            fail_job(db, job, stage=None, code=result.code, message=result.message, retryable=result.retryable)
            db.commit()
            log.warning("job %s could not be started: %s", job_id, result.code)


def dispatch_pending() -> int:
    """Start queued jobs while capacity is free. Safe to call at any time, from any thread."""
    if not gen_settings.dispatch_configured:
        return 0
    started = 0
    with _dispatch_lock:
        while True:
            claimed = _claim_next()
            if claimed is None:
                return started
            job_id, payload = claimed
            result = post_job(gen_settings.n8n_webhook_url, gen_settings.n8n_webhook_secret, payload, gen_settings.dispatch_timeout_seconds)
            if result.ok:
                started += 1
                log.info("job %s dispatched to n8n", job_id)
            else:
                _record_dispatch_failure(job_id, result)


def sweep_stale(*, video_resume_deadline: datetime | None = None) -> int:
    """Fail active jobs that stopped reporting (n8n crashed, was restarted, or cannot reach this API)."""
    failed = 0
    with SessionLocal() as db:
        now = utcnow()
        for job in db.scalars(select(GenerationJob).where(GenerationJob.status.in_(JOB_ACTIVE))).all():
            if defer_stale_video(job.status, job.current_stage, now, video_resume_deadline):
                continue
            reason = stale_reason(
                job.status, now,
                created_at=_aware(job.created_at), dispatched_at=_aware(job.dispatched_at),
                last_heartbeat_at=_aware(job.last_heartbeat_at),
                stale_dispatched_minutes=gen_settings.stale_dispatched_minutes,
                stale_running_minutes=gen_settings.stale_running_minutes,
            )
            if reason:
                fail_job(db, job, stage=job.current_stage, code=reason[0], message=reason[1], retryable=True)
                failed += 1
                log.warning("job %s marked failed: %s", job.id, reason[0])
        db.commit()
    return failed


def run_sweeper(stop: threading.Event) -> None:
    """Background loop started by the app: fail silent jobs, then start queued ones (also after a restart)."""
    previous_sweep = video_deadline = None
    while True:
        now = utcnow()
        video_deadline = render_resume_deadline(
            now, previous_sweep, video_deadline, gen_settings.sweeper_interval_seconds,
        )
        previous_sweep = now
        try:
            sweep_stale(video_resume_deadline=video_deadline)
            dispatch_pending()
        except Exception:  # noqa: BLE001  (a database hiccup must not kill the loop)
            log.exception("generation sweeper iteration failed")
        if stop.wait(gen_settings.sweeper_interval_seconds):
            return
