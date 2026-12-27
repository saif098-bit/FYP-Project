"""Server-to-server endpoints called by n8n. Not cookie/CSRF based: each call carries a per-job token.

Authorization: Bearer <token>, where token = HMAC(N8N_CALLBACK_SECRET, job_id + attempt).
A token only works for its own job and attempt, so one leaked token cannot touch another job.
"""
import hmac
import logging
import os
import tempfile
import uuid
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from ..database import get_db
from ..generation_media import allowed_types, asset_filename, job_dir, sniff_content_type
from ..generation_models import (
    ASSET_KINDS,
    INDEXED_KINDS,
    JOB_ACTIVE,
    GenerationJob,
    JobEvent,
    StoryAsset,
)
from ..generation_schemas import AssetOut, CompleteIn, ExecutionFailIn, FailIn, JobOut, ProgressIn, job_to_out
from ..generation_service import dispatch_pending, fail_job
from ..generation_security import verify_job_token
from ..generation_settings import gen_settings
from ..models import Story, utcnow
from .auth import api_error

log = logging.getLogger("storyspark.n8n")

router = APIRouter(prefix="/internal/n8n", tags=["n8n-callbacks"])


def get_callback_job(job_id: str, request: Request, db: Session = Depends(get_db)) -> GenerationJob:
    if not gen_settings.callbacks_configured:
        raise api_error(503, "callbacks_not_configured", "N8N_CALLBACK_SECRET (32+ characters) is not set.")
    bad = api_error(401, "invalid_job_token", "Invalid job credentials.")
    header = request.headers.get("authorization", "")
    token = header[7:].strip() if header.lower().startswith("bearer ") else ""
    try:
        jid = uuid.UUID(job_id)
    except ValueError:
        raise bad
    job = db.get(GenerationJob, jid)
    if not job or not verify_job_token(gen_settings.n8n_callback_secret, job.id, job.attempt, token):
        raise bad  # same answer for "no such job" and "wrong token"
    return job


def _require_active(job: GenerationJob) -> None:
    if job.status not in JOB_ACTIVE or (job.result or {}).get("r2_state") == "pending":
        raise api_error(409, "job_not_active", f"This job is {job.status}; it no longer accepts updates.")


def _story(db: Session, job: GenerationJob) -> Story | None:
    return db.get(Story, job.story_id)


@router.post("/jobs/{job_id}/progress", response_model=JobOut)
def post_progress(body: ProgressIn, job: GenerationJob = Depends(get_callback_job), db: Session = Depends(get_db)):
    _require_active(job)
    if body.step is not None and body.total_steps is not None and body.step > body.total_steps:
        raise api_error(422, "validation_error", "step cannot be greater than total_steps.")
    now = utcnow()
    if job.status == "dispatched":
        job.status = "running"
        job.started_at = now
    state = dict(job.stage_state or {})
    state[body.stage] = body.state
    job.stage_state = state  # reassign so the JSON column change is detected
    job.current_stage = body.stage
    job.step_current = body.step
    job.step_total = body.total_steps
    job.message = body.message
    if body.n8n_execution_id:
        job.n8n_execution_id = body.n8n_execution_id
    job.last_heartbeat_at = now
    db.add(
        JobEvent(
            job_id=job.id, attempt=job.attempt, stage=body.stage, state=body.state,
            step_current=body.step, step_total=body.total_steps, message=body.message,
        )
    )
    story = _story(db, job)
    if story and story.status != "generating":
        story.status = "generating"
        story.updated_at = now
    db.commit()
    return job_to_out(job)


@router.put("/jobs/{job_id}/assets/{kind}", response_model=AssetOut)
async def put_asset(
    kind: str,
    request: Request,
    index: int = Query(0, ge=0, le=999),
    job: GenerationJob = Depends(get_callback_job),
    db: Session = Depends(get_db),
):
    """Raw binary body (n8n HTTP Request -> Body Content Type 'n8n Binary File'). Replaces any earlier upload."""
    _require_active(job)
    if kind not in ASSET_KINDS:
        raise api_error(400, "invalid_kind", f"kind must be one of: {', '.join(ASSET_KINDS)}.")
    if kind in INDEXED_KINDS:
        if not 1 <= index <= gen_settings.max_comic_pages:
            raise api_error(400, "invalid_index", f"{kind} index must be 1..{gen_settings.max_comic_pages}.")
    elif index != 0:
        raise api_error(400, "invalid_index", f"index is not used for {kind}.")

    declared = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if declared not in allowed_types(kind):
        raise api_error(415, "unsupported_type", f"{kind} must be one of: {', '.join(allowed_types(kind))}.")
    limit = (gen_settings.max_video_mb if kind == "video" else gen_settings.max_image_mb) * 1024 * 1024
    try:
        if int(request.headers.get("content-length", "0")) > limit:
            raise api_error(413, "too_large", "File is too large.")
    except ValueError:
        pass

    root = gen_settings.media_root
    folder = job_dir(root, job.user_id, job.story_id, job.id)
    await run_in_threadpool(folder.mkdir, parents=True, exist_ok=True)
    filename = asset_filename(kind, index, declared)
    final = folder / filename
    size = 0
    head = b""
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=folder, prefix=".u", delete=False) as fh:
            tmp = Path(fh.name)
            async for chunk in request.stream():
                if not chunk:
                    continue
                size += len(chunk)
                if size > limit:
                    raise api_error(413, "too_large", "File is too large.")
                if len(head) < 16:
                    head += chunk[: 16 - len(head)]
                    if len(head) >= 12 and sniff_content_type(head) != declared:
                        raise api_error(415, "content_mismatch", "File content does not match its Content-Type.")
                await run_in_threadpool(fh.write, chunk)
        if size < 12 or sniff_content_type(head) != declared:
            raise api_error(415, "content_mismatch", "File content does not match its Content-Type.")
        os.replace(tmp, final)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)

    rel = final.relative_to(root).as_posix()
    asset = db.scalar(
        select(StoryAsset).where(StoryAsset.job_id == job.id, StoryAsset.kind == kind, StoryAsset.page_index == index)
    )
    if asset:
        if asset.rel_path != rel:  # same slot, different extension: drop the old file
            (root / asset.rel_path).unlink(missing_ok=True)
        asset.content_type, asset.size_bytes, asset.rel_path = declared, size, rel
    else:
        asset = StoryAsset(
            job_id=job.id, story_id=job.story_id, user_id=job.user_id, kind=kind, page_index=index,
            content_type=declared, size_bytes=size, rel_path=rel,
        )
        db.add(asset)
    job.last_heartbeat_at = utcnow()
    db.commit()
    return AssetOut(kind=kind, index=index, content_type=declared, size_bytes=size)


@router.post("/jobs/{job_id}/complete", response_model=JobOut)
def post_complete(
    body: CompleteIn,
    background_tasks: BackgroundTasks,
    job: GenerationJob = Depends(get_callback_job),
    db: Session = Depends(get_db),
):
    if job.status == "completed" or (job.result or {}).get("r2_state") == "pending":
        return job_to_out(job)  # idempotent: n8n may retry this call
    _require_active(job)

    assets = db.scalars(select(StoryAsset).where(StoryAsset.job_id == job.id)).all()
    pages = sorted(a.page_index for a in assets if a.kind == "comic_page")
    intro = sorted(a.page_index for a in assets if a.kind == "intro_page")
    scenes = [a for a in assets if a.kind == "scene_image"]
    problems: list[str] = []
    if not any(a.kind == "video" for a in assets):
        problems.append("video missing")
    if not pages:
        problems.append("no comic pages")
    elif pages != list(range(1, len(pages) + 1)):
        problems.append("comic page numbers must be contiguous starting at 1")
    if intro and intro != list(range(1, len(intro) + 1)):
        problems.append("intro page numbers must be contiguous starting at 1")
    if body.page_count is not None and pages and body.page_count != len(pages):
        problems.append(f"page_count {body.page_count} does not match {len(pages)} uploaded story pages")
    if body.scene_count is not None and body.scene_count != len(scenes):
        problems.append(f"scene_count {body.scene_count} does not match {len(scenes)} uploaded scene images")
    if sorted(a.page_index for a in scenes) != list(range(1, len(scenes) + 1)):
        problems.append("scene image numbers must be contiguous starting at 1")
    if problems:
        raise api_error(409, "incomplete_assets", "Cannot complete: " + "; ".join(problems) + ".")

    now = utcnow()
    from .. import cloud_media
    # Only the Docker worker can read staged files. Vercel must wait for
    # the verified R2 paths and PDF to be committed together.
    publishing = gen_settings.cloud_worker
    if publishing and not cloud_media.bucket:
        raise api_error(503, "storage_unavailable", "Story storage is unavailable.")
    job.status = "running" if publishing else "completed"
    job.finished_at = None if publishing else now
    job.last_heartbeat_at = now
    job.message = "Saving and checking your video and comic..." if publishing else None
    from ..lesson_quality import refine
    job.result = {
        **({"r2_state":"pending"} if cloud_media.bucket else {}),
        "scene_count": body.scene_count,
        "page_count": len(pages),
        "intro_page_count": len(intro),
        "scene_image_count": len(scenes),
        "video_duration_seconds": body.video_duration_seconds,
        "has_cover": any(a.kind == "cover" for a in assets),
        "warnings": body.warnings,
        "content": refine(body.content, getattr(job, "input_snapshot", None), job.story_id) if body.content else None,
    }
    story = _story(db, job)
    if story:
        story.status = "generating" if publishing else "completed"
        story.updated_at = now
    db.commit()
    if cloud_media.bucket:
        background_tasks.add_task(cloud_media.transfer,job.id)
    background_tasks.add_task(dispatch_pending)  # a queued story may start now
    return job_to_out(job)


@router.post("/jobs/{job_id}/fail", response_model=JobOut)
def post_fail(
    body: FailIn,
    background_tasks: BackgroundTasks,
    job: GenerationJob = Depends(get_callback_job),
    db: Session = Depends(get_db),
):
    if job.status == "failed" or (job.result or {}).get("r2_state") == "pending":
        return job_to_out(job)  # idempotent
    if job.status == "completed":
        raise api_error(409, "job_not_active", "This job already completed.")
    if job.status not in JOB_ACTIVE:
        raise api_error(409, "job_not_active", f"This job is {job.status}.")
    now = utcnow()
    job.status = "failed"
    job.finished_at = now
    job.last_heartbeat_at = now
    job.error_stage = body.stage or job.current_stage
    job.error_code = body.code
    job.error_message = body.message
    job.retryable = body.retryable
    story = _story(db, job)
    if story:
        story.status = "failed"
        story.updated_at = now
    db.commit()
    log.warning("job %s failed at %s: %s", job.id, job.error_stage, body.code)
    background_tasks.add_task(dispatch_pending)
    return job_to_out(job)


@router.post("/executions/fail", response_model=JobOut)
def post_execution_failure(
    body: ExecutionFailIn,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Called by the n8n error handler when an execution crashed. It only knows the execution id, so it
    authenticates with the shared webhook secret (header X-StorySpark-Secret) instead of a per-job token."""
    if len(gen_settings.n8n_webhook_secret) < 16:
        raise api_error(503, "callbacks_not_configured", "N8N_WEBHOOK_SECRET is not set.")
    presented = request.headers.get("x-storyspark-secret", "")
    if not hmac.compare_digest(presented.encode("utf-8"), gen_settings.n8n_webhook_secret.encode("utf-8")):
        raise api_error(401, "invalid_secret", "Invalid credentials.")
    job = db.scalar(
        select(GenerationJob)
        .where(GenerationJob.n8n_execution_id == body.execution_id, GenerationJob.status.in_(JOB_ACTIVE))
        .order_by(GenerationJob.created_at.desc())
        .limit(1)
        .with_for_update()
    )
    if job is None:
        raise api_error(404, "job_not_found", "No active job belongs to this execution.")
    if (job.result or {}).get("r2_state") == "pending":
        return job_to_out(job)
    where = f"Step \"{body.node}\" failed" if body.node else "The workflow stopped"
    detail = f": {body.message}" if body.message else "."
    if body.message == "image_provider_moderation" and job.attempt < job.max_attempts:
        story = db.get(Story, job.story_id)
        snapshot = dict(job.input_snapshot or {})
        if story and snapshot.get("learning_objectives"):
            # Discard the blocked scene and its images. Build a new, gentle story
            # from the learning objectives only, using the same provider checks.
            goal = snapshot["learning_objectives"][0]
            now = utcnow()
            fail_job(db, job, stage=job.current_stage, code="image_provider_moderation",
                     message="An image was flagged. Lernova AI is preparing a new illustration plan.",
                     retryable=False)
            replacement = GenerationJob(
                story_id=job.story_id, user_id=job.user_id, status="queued",
                attempt=job.attempt + 1, max_attempts=job.max_attempts,
                stage_state={}, created_at=now, message="Preparing an alternative story for the same lesson.",
                input_snapshot={
                    "topic": goal,
                    "title": "A Story About " + goal[:95],
                    "age_group": snapshot.get("age_group") or story.age_group,
                    "learning_objectives": snapshot["learning_objectives"],
                    "notes": "Create a new, gentle picture-book story in a familiar setting with a calm discussion and fully clothed characters.",
                },
            )
            story.status = "queued"
            story.updated_at = now
            db.add(replacement)
            db.commit()
            background_tasks.add_task(dispatch_pending)
            return job_to_out(replacement)

    if body.message == "image_provider_moderation":
        fail_job(db, job, stage=job.current_stage, code="image_provider_moderation",
                 message="The image provider flagged a scene. Lernova AI could not finish an illustrated version of this lesson after checking with the image provider.",
                 retryable=False)
    else:
        fail_job(db, job, stage=job.current_stage, code="n8n_execution_failed", message=where + detail, retryable=True)
    db.commit()
    log.warning("job %s failed in n8n execution %s at node %s", job.id, body.execution_id, body.node)
    background_tasks.add_task(dispatch_pending)
    return job_to_out(job)
