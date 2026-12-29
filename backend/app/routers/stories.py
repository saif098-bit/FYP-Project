import logging
import uuid

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..generation_models import GenerationJob, StoryAsset
from ..models import Story, User, utcnow
from ..schemas import MessageOut
from ..story_options import MAX_STORIES_PER_USER
from ..story_schemas import StoryIn, StoryListItem, StoryListOut, StoryOut
from .auth import api_error, get_current_user, require_csrf_header

log = logging.getLogger("storyspark.stories")

router = APIRouter(prefix="/stories", tags=["stories"], dependencies=[Depends(require_csrf_header)])


def get_owned_story(db: Session, user: User, story_id: str, *, lock: bool = False) -> Story:
    """Ownership comes from the authenticated session only. Other users' stories look like 'not found'."""
    not_found = api_error(404, "not_found", "Story not found.")
    try:
        sid = uuid.UUID(story_id)
    except ValueError:
        raise not_found
    query = select(Story).where(Story.id == sid, Story.user_id == user.id, Story.language == "en")
    story = db.scalar(query.with_for_update() if lock else query)
    if not story:
        raise not_found
    return story


@router.get("", response_model=StoryListOut)
def list_stories(
    response: Response,
    limit: int = Query(50, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from ..cloud_media import cover_preview

    response.headers["Cache-Control"] = "private, no-store"
    # One query for the page, total and owner-scoped artwork. Pick the job first
    # so a missing cover never falls back to an older generation.
    latest = (
        select(GenerationJob.id)
        .where(GenerationJob.story_id == Story.id, GenerationJob.user_id == user.id,
               GenerationJob.status == "completed")
        .order_by(GenerationJob.created_at.desc(), GenerationJob.id.desc())
        .limit(1).correlate(Story).scalar_subquery()
    )
    cover = (
        select(StoryAsset.id)
        .where(StoryAsset.story_id == Story.id, StoryAsset.user_id == user.id,
               StoryAsset.job_id == latest, StoryAsset.kind.in_(("cover", "scene_image")))
        .order_by(StoryAsset.kind, StoryAsset.page_index)
        .limit(1).correlate(Story).scalar_subquery()
    )
    rows = db.execute(
        select(Story, StoryAsset, func.count().over())
        .outerjoin(StoryAsset, StoryAsset.id == cover)
        .where(Story.user_id == user.id, Story.language == "en")
        .order_by(Story.updated_at.desc()).limit(limit)
    ).all()
    items = []
    for story, asset, _ in rows:
        item = StoryListItem.model_validate(story)
        if asset and story.status == "completed":
            item.cover_url = f"/api/stories/{story.id}/media/{asset.kind}?index={asset.page_index}"
            item.cover_preview_url = cover_preview(asset)
        items.append(item)
    return StoryListOut(items=items, total=rows[0][2] if rows else 0)


@router.post("", response_model=StoryOut, status_code=201)
def create_story(body: StoryIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    count = db.scalar(select(func.count()).select_from(Story).where(Story.user_id == user.id, Story.language == "en")) or 0
    if count >= MAX_STORIES_PER_USER:
        raise api_error(409, "story_limit", f"You can keep up to {MAX_STORIES_PER_USER} stories for now.")
    story = Story(
        user_id=user.id,  # from the session, never from the request body
        title=body.title,
        topic=body.topic,
        age_group=body.age_group,
        learning_objectives=body.learning_objectives,
        notes=body.notes,
        status="draft",
    )
    db.add(story)
    db.commit()
    return StoryOut.model_validate(story)


@router.get("/{story_id}", response_model=StoryOut)
def get_story(story_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return StoryOut.model_validate(get_owned_story(db, user, story_id))


@router.put("/{story_id}", response_model=StoryOut)
def update_story(story_id: str, body: StoryIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = get_owned_story(db, user, story_id, lock=True)
    if story.status not in ("draft", "failed"):
        raise api_error(409, "not_editable", "Only drafts and failed stories can be edited.")
    story.status = "draft"
    story.title = body.title
    story.topic = body.topic
    story.age_group = body.age_group
    story.learning_objectives = body.learning_objectives
    story.notes = body.notes
    story.updated_at = utcnow()
    db.commit()
    return StoryOut.model_validate(story)


@router.delete("/{story_id}", response_model=MessageOut)
def delete_story(story_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = get_owned_story(db, user, story_id, lock=True)
    if story.status in ("queued", "generating"):
        raise api_error(409, "generation_active", "This story is being generated. Please wait until it finishes before deleting it.")
    from ..generation_models import StoryAsset
    if db.scalar(select(StoryAsset.id).where(StoryAsset.story_id==story.id).limit(1)):
        raise api_error(403,"admin_required","Only an administrator can remove stored story media.")
    db.delete(story)
    db.commit()
    return MessageOut(message="Story deleted.")
