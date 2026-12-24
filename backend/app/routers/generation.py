"""Browser-facing, read-only view of a story's generation job. Same cookie auth and ownership rules as /stories."""
from fastapi import APIRouter, BackgroundTasks, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..generation_models import GenerationJob, JobEvent, StoryAsset
from ..generation_schemas import AssetOut, EventOut, GenerateOut, GenerationStatusOut, job_to_out
from ..generation_service import dispatch_pending, request_generation
from ..models import User
from .auth import get_current_user, require_csrf_header
from .stories import get_owned_story

router = APIRouter(prefix="/stories", tags=["generation"], dependencies=[Depends(require_csrf_header)])


@router.get("/{story_id}/generation", response_model=GenerationStatusOut)
def get_generation(story_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = get_owned_story(db, user, story_id)  # 404 for anyone else's story
    job = db.scalar(
        select(GenerationJob)
        .where(GenerationJob.story_id == story.id, GenerationJob.user_id == user.id)
        .order_by(GenerationJob.created_at.desc())
        .limit(1)
    )
    if not job:
        return GenerationStatusOut(job=None, events=[], assets=[])
    events = db.scalars(
        select(JobEvent).where(JobEvent.job_id == job.id).order_by(JobEvent.created_at.desc()).limit(200)
    ).all()
    assets = db.scalars(
        select(StoryAsset).where(StoryAsset.job_id == job.id).order_by(StoryAsset.kind, StoryAsset.page_index)
    ).all()
    return GenerationStatusOut(
        job=job_to_out(job),
        events=[
            EventOut(stage=e.stage, state=e.state, step=e.step_current, total_steps=e.step_total, message=e.message, at=e.created_at)
            for e in reversed(events)
        ],
        assets=[AssetOut(kind=a.kind, index=a.page_index, content_type=a.content_type, size_bytes=a.size_bytes) for a in assets],
    )


@router.post("/{story_id}/generate", response_model=GenerateOut, status_code=202)
def start_generation(
    story_id: str,
    background_tasks: BackgroundTasks,
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Queue generation for one of the caller's stories. Repeating the request while a job is active returns that job."""
    story = get_owned_story(db, user, story_id)  # 404 for anyone else's story
    job, created = request_generation(db, user, story.id)
    if not created:
        response.status_code = 200
    from ..config import settings
    if settings.cloud_library:
        from ..worker_bridge import notify
        try:
            notify()
        except Exception:
            # Job remains durable in Neon. The worker periodically checks for missed notifications.
            import logging
            logging.getLogger(__name__).warning("Queue notification failed after job committed")
    else:
        background_tasks.add_task(dispatch_pending)
    return GenerateOut(job=job_to_out(job), already_active=not created)
