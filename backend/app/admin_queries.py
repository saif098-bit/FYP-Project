import re
from datetime import date, datetime, time, timedelta, timezone

from sqlalchemy import distinct, func, select, true

from .generation_models import GenerationJob, JobEvent, StoryAsset
from .models import ActivityResult, Story, User, utcnow


def count(db, entity, *conditions) -> int:
    return db.scalar(select(func.count()).select_from(entity).where(*conditions)) or 0


def date_filters(column, start: date | None, end: date | None):
    if start:
        yield column >= datetime.combine(start, time.min, timezone.utc)
    if end:
        yield column <= datetime.combine(end, time.max, timezone.utc)


def paged(db, query, page, size):
    total = count(db, query.order_by(None).subquery())
    return db.execute(query.offset((page - 1) * size).limit(size)).all(), total


def user_view(user, stories=0):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "created_at": user.created_at,
            "last_login_at": user.last_login_at, "verified_at": user.verified_at, "active": user.is_active,
            "status": "inactive" if not user.is_active else "active" if user.is_verified else "unverified", "stories": stories}


def completed_stories_by_user():
    return select(func.count()).where(Story.user_id == User.id, Story.status == "completed").correlate(User).scalar_subquery()


def story_view(story, owner):
    return {"id": story.id, "title": story.title, "topic": story.topic, "age_group": story.age_group,
            "status": story.status, "created_at": story.created_at, "updated_at": story.updated_at,
            "user_id": owner.id, "owner": owner.name, "owner_email": owner.email}


def safe_failure(job):
    if not job.error_code and not job.error_message:
        return None
    code = job.error_code or ""
    detail = job.error_message or ""
    scene_gate = code == "n8n_execution_failed" and detail.startswith('Step "Verify All Scenes Generated" failed')
    reasons = {
        "n8n_no_start": "The workflow did not report that it started.",
        "n8n_stalled": "The workflow stopped reporting progress.",
        "n8n_webhook_not_found": "The production workflow webhook was unavailable.",
        "dispatch_timeout": "The workflow did not accept the request before the dispatch deadline.",
        "incomplete_assets": "The workflow reported completion with missing media.",
    }
    patterns = (
        (r'4006|daily free allocation|allocation is exhausted', 'Image provider quota is unavailable.'),
        (r'429|too many requests|rate.?limit', 'A provider reported a request limit.'),
        (r'401|403|bad credentials|unauthorized', 'A service rejected authentication or access.'),
        (r'timed?\s*out|timeout|deadline', 'A service request timed out.'),
        (r'malformed|invalid|truncated JSON', 'A generated response failed validation.'),
        (r'visual review|Verify All Scenes', 'A scene did not pass visual review.'),
        (r'bad request|HTTP 400', 'A service rejected the request parameters.'),
        (r'missing|incomplete', 'Required data or media was missing.'),
    )
    message = reasons.get(code) or next((label for pattern, label in patterns if re.search(pattern, detail, re.I)),
                                         "The workflow reported an error. Use its execution ID to investigate in n8n.")
    if scene_gate:
        message = f"{message} Workflow step failed: Verify All Scenes Generated."
    public_code = code if code in reasons or code == "n8n_execution_failed" else "generation_error"
    return {"code": public_code, "message": message, "stage": "images" if scene_gate else job.error_stage,
            "retryable": job.retryable}


def job_view(job, story, owner):
    return {"id": job.id, "story_id": story.id, "title": story.title, "user_id": owner.id, "owner": owner.name,
            "status": job.status, "attempt": job.attempt, "current_stage": job.current_stage,
            "created_at": job.created_at, "started_at": job.started_at, "finished_at": job.finished_at,
            "stage_state": job.stage_state or {}, "error": safe_failure(job),
            "execution_id": job.n8n_execution_id if re.fullmatch(r"\d{1,16}", job.n8n_execution_id or "") else None}


def jobs_query():
    return select(GenerationJob, Story, User).join(Story, Story.id == GenerationJob.story_id).join(User, User.id == GenerationJob.user_id)


def recent_jobs(db, *conditions, limit=6):
    return [job_view(*row) for row in db.execute(jobs_query().where(*conditions)
            .order_by(GenerationJob.created_at.desc(), GenerationJob.id.desc()).limit(limit))]


def media_story_counts(db):
    return dict(db.execute(select(StoryAsset.kind, func.count(distinct(StoryAsset.story_id)))
        .join(GenerationJob, GenerationJob.id == StoryAsset.job_id)
        .where(GenerationJob.status == "completed").group_by(StoryAsset.kind)).all())


def overview(db, days):
    first = utcnow().date() - timedelta(days=days - 1)
    first_at = datetime.combine(first, time.min, timezone.utc)
    rows = {first + timedelta(days=i): {"date": str(first + timedelta(days=i)), "users": 0,
            "completed": 0, "failed": 0, "videos": 0, "comics": 0} for i in range(days)}
    signup_day = func.date(func.timezone("UTC", User.created_at))
    job_day = func.date(func.timezone("UTC", GenerationJob.finished_at))
    for day, value in db.execute(select(signup_day, func.count()).where(User.created_at >= first_at).group_by(signup_day)):
        if day in rows:
            rows[day]["users"] = value
    for day, status, value in db.execute(select(job_day, GenerationJob.status, func.count())
            .where(GenerationJob.finished_at >= first_at, GenerationJob.status.in_(("completed", "failed")))
            .group_by(job_day, GenerationJob.status)):
        if day in rows:
            rows[day][status] = value
    for day, kind, value in db.execute(select(job_day, StoryAsset.kind, func.count(distinct(StoryAsset.job_id)))
            .join(GenerationJob, GenerationJob.id == StoryAsset.job_id)
            .where(GenerationJob.finished_at >= first_at, GenerationJob.status == "completed", StoryAsset.kind.in_(("video", "comic_page")))
            .group_by(job_day, StoryAsset.kind)):
        if day in rows:
            rows[day]["videos" if kind == "video" else "comics"] = value
    media = media_story_counts(db)
    statuses = dict(db.execute(select(GenerationJob.status, func.count()).group_by(GenerationJob.status)).all())
    return {"metrics": {"users": count(db, User), "active_users": count(db, User, User.is_active.is_(True),
                User.is_verified.is_(True), User.last_login_at >= utcnow() - timedelta(days=30)),
            "stories": count(db, Story, Story.status == "completed"), "videos": media.get("video", 0),
            "comics": media.get("comic_page", 0), "generations": sum(statuses.values()), "failed": statuses.get("failed", 0)},
            "trend": list(rows.values()), "statuses": statuses,
            "registrations": [user_view(*row) for row in db.execute(select(User, completed_stories_by_user())
                              .order_by(User.created_at.desc(), User.id.desc()).limit(6))],
            "recent_jobs": recent_jobs(db)}


def analytics(db):
    complete = Story.status == "completed"
    topic = func.lower(func.trim(Story.topic))
    objective = func.json_array_elements_text(Story.learning_objectives).table_valued("value").lateral()
    objective_key = func.lower(func.trim(objective.c.value))

    def groups(query):
        return [{"label": label, "count": value} for label, value in db.execute(query)]

    return {
        "topics": groups(select(func.min(Story.topic), func.count()).where(complete).group_by(topic)
                         .order_by(func.count().desc(), topic).limit(8)),
        "ages": groups(select(Story.age_group, func.count()).where(complete).group_by(Story.age_group).order_by(Story.age_group)),
        "objectives": groups(select(func.min(objective.c.value), func.count(distinct(Story.id)))
                             .select_from(Story).join(objective, true()).where(complete).group_by(objective_key)
                             .order_by(func.count(distinct(Story.id)).desc(), objective_key).limit(8)),
        "materials": media_story_counts(db),
        "quiz_stories": db.scalar(select(func.count(distinct(GenerationJob.story_id))).where(
            GenerationJob.status == "completed", GenerationJob.result["content"]["quiz"]["version"].as_integer() == 1)) or 0,
        "quiz_outcomes": groups(select(ActivityResult.outcome, func.count()).group_by(ActivityResult.outcome).order_by(ActivityResult.outcome)),
    }


def event_view(event: JobEvent):
    return {"id": event.id, "attempt": event.attempt, "stage": event.stage, "state": event.state,
            "created_at": event.created_at, "step_current": event.step_current, "step_total": event.step_total}
