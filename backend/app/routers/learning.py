import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ActivityResult, Story, User
from .auth import api_error, get_current_user, require_csrf_header
from .library import _latest_completed_job
from .stories import get_owned_story

router = APIRouter(tags=["learning"], dependencies=[Depends(require_csrf_header)])


class Answer(BaseModel):
    attempt: uuid.UUID
    learner: str = Field(min_length=1, max_length=60)
    index: int = Field(ge=0, le=3)
    prompt: str = Field(max_length=2000)
    first: int | None = Field(default=None, ge=0)
    last: int | None = Field(default=None, ge=0)
    hint: bool = False
    revealed: bool = False


@router.post("/stories/{story_id}/activity-results")
def record(story_id: str, body: Answer, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = get_owned_story(db, user, story_id)
    job = _latest_completed_job(db, story)
    content = ((job.result or {}).get("content") or {}) if job else {}
    activities = (content.get("quiz") or {}).get("activities") or []
    if body.index >= len(activities) or activities[body.index]["prompt"] != body.prompt:
        raise api_error(409, "activity_changed", "Reopen the story to load its current activities.")
    activity = activities[body.index]
    learner = body.learner.strip()
    if not learner:
        raise api_error(422, "missing_learner", "Enter a learner name or nickname.")
    if activity["kind"] in ("choice", "branch"):
        if any(i is not None and i >= len(activity["options"]) for i in (body.first, body.last)):
            raise api_error(422, "invalid_choice", "Choose an available answer.")
        correct = activity["answer_index"]
        outcome = ("skipped" if body.last != correct else
                   "independent" if body.first == correct and not body.hint else "with practice")
    else:
        outcome = "reviewed" if body.revealed else "skipped"
    goals = content.get("learning_objectives") or story.learning_objectives
    objective = goals[0] if len(goals) == 1 else None
    db.execute(insert(ActivityResult).values(story_id=story.id, attempt=body.attempt, position=body.index,
        learner=learner, objective=objective, prompt=body.prompt, outcome=outcome).on_conflict_do_nothing(
        index_elements=["story_id", "attempt", "position"]))
    db.commit()
    return {"saved": True}


@router.get("/learner-progress")
def progress(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(ActivityResult, Story).join(Story, Story.id == ActivityResult.story_id)
                      .where(Story.user_id == user.id).order_by(ActivityResult.created_at.desc()))
    return [dict(learner=a.learner, story_id=s.id, title=s.title, objective=a.objective,
                 prompt=a.prompt, outcome=a.outcome, recorded_at=a.created_at) for a, s in rows]
