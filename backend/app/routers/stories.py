import logging
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Story, User, utcnow
from ..schemas import MessageOut
from ..story_options import MAX_STORIES_PER_USER
from ..story_schemas import StoryIn, StoryListOut, StoryOut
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
    limit: int = Query(50, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total = db.scalar(select(func.count()).select_from(Story).where(Story.user_id == user.id, Story.language == "en")) or 0
    rows = db.scalars(
        select(Story).where(Story.user_id == user.id, Story.language == "en").order_by(Story.updated_at.desc()).limit(limit)
    ).all()
    return StoryListOut(items=[StoryOut.model_validate(r) for r in rows], total=total)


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
