import os
import uuid
from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import utcnow, AssessmentEvidence, ActivityResult, Story, User
from .auth import api_error, get_current_user, require_csrf_header
from .library import _latest_completed_job
from .stories import get_owned_story

router = APIRouter(tags=["learning"], dependencies=[Depends(require_csrf_header)])


class Answer(BaseModel):
    attempt: uuid.UUID
    learner: str = Field(min_length=1, max_length=60)
    index: int = Field(ge=0, le=5)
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
    phase = "transfer" if activity.get("mode") == "transfer" else "post"
    db.execute(insert(AssessmentEvidence).values(
        story_id=story.id, attempt=body.attempt, position=body.index, phase=phase,
        response={"question": activity, "first": body.first, "last": body.last,
                  "hint_used": body.hint, "revealed": body.revealed, "generation_id": str(job.id)},
    ).on_conflict_do_nothing(index_elements=["story_id", "attempt", "position"]))
    db.commit()
    return {"saved": True}


@router.get("/learner-progress")
def progress(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(ActivityResult, Story).join(Story, Story.id == ActivityResult.story_id)
                      .where(Story.user_id == user.id, Story.language == "en")
                      .order_by(ActivityResult.created_at.desc(), ActivityResult.attempt, ActivityResult.position))
    return [dict(learner=a.learner, story_id=s.id, title=s.title, objective=a.objective,
                 prompt=a.prompt, outcome=a.outcome, recorded_at=a.created_at) for a, s in rows]

@router.get("/learner-progress/details")
def progress_details(response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    owned = (Story.user_id == user.id, Story.language == "en")
    evidence = db.execute(select(AssessmentEvidence, Story.title).join(
        Story, Story.id == AssessmentEvidence.story_id
    ).where(*owned, AssessmentEvidence.phase.in_(("pre", "delayed"))))
    checkpoints = []
    for item, title in evidence:
        data = item.response
        if not isinstance(data, dict):
            continue
        question = data.get("question")
        if not isinstance(question, dict) or not isinstance(question.get("prompt"), str):
            continue
        if not all(isinstance(data.get(key), str) and data[key].strip()
                   for key in ("learner", "recorded_at", "generation_id")):
            continue
        if not isinstance(data.get("correct"), bool):
            continue
        checkpoints.append(dict(learner=data["learner"], story_id=item.story_id, title=title,
                                generation_id=data["generation_id"], index=item.position,
                                phase=item.phase, prompt=question["prompt"],
                                correct=data["correct"], recorded_at=data["recorded_at"]))
    completed = db.scalars(select(Story).where(*owned, Story.status == "completed")
                           .order_by(Story.updated_at.desc(), Story.id).limit(8))
    return {"results": progress(user, db), "checkpoints": checkpoints,
            "recent_stories": [dict(story_id=s.id, title=s.title) for s in completed]}


class CheckpointAnswer(BaseModel):
    learner: str = Field(min_length=1, max_length=60)
    phase: Literal["pre", "delayed"]
    index: int = Field(ge=0, le=5)
    prompt: str = Field(min_length=1, max_length=2000)
    selected: int = Field(ge=0, le=3)
    attempt: uuid.UUID


@router.post("/stories/{story_id}/assessment-checkpoints")
def checkpoint(story_id: str, body: CheckpointAnswer, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = get_owned_story(db, user, story_id, lock=True)
    job = _latest_completed_job(db, story)
    content = ((job.result or {}).get("content") or {}) if job else {}
    activities = (content.get("quiz") or {}).get("activities") or []
    activity = activities[body.index] if body.index < len(activities) else {}
    learner = body.learner.strip()
    if not learner or activity.get("prompt") != body.prompt or activity.get("kind") not in ("branch", "choice"):
        raise api_error(422, "invalid_checkpoint", "Reopen the story and enter your learner nickname.")
    if body.selected >= len(activity["options"]):
        raise api_error(422, "invalid_choice", "Choose an available answer.")
    key = (story.id, body.attempt, body.index)
    existing = db.get(AssessmentEvidence, key)
    if existing:
        if existing.phase != body.phase or existing.response.get("learner") != learner or existing.response.get("selected") != body.selected:
            raise api_error(409, "already_saved", "This attempt already has a response.")
        return {"correct": existing.response["correct"], "feedback": activity["feedback"]}
    history = db.scalars(select(ActivityResult).where(ActivityResult.story_id == story.id,
        ActivityResult.learner == learner, ActivityResult.prompt == body.prompt)
        .order_by(ActivityResult.created_at.desc()).limit(1)).first()
    if body.phase == "pre" and history:
        raise api_error(409, "already_practised", "You have already practised this question.")
    prior = db.scalars(select(AssessmentEvidence).where(AssessmentEvidence.story_id == story.id,
        AssessmentEvidence.phase == body.phase, AssessmentEvidence.position == body.index,
        AssessmentEvidence.response["learner"].as_string() == learner,
        AssessmentEvidence.response["generation_id"].as_string() == str(job.id))
        .order_by(AssessmentEvidence.response["recorded_at"].as_string().desc()).limit(1)).first()
    now = utcnow()
    if body.phase == "pre" and prior:
        raise api_error(409, "baseline_saved", "Your starting answer is already saved.")
    if body.phase == "delayed":
        from datetime import datetime
        interval = timedelta(hours=max(1, int(os.getenv("ASSESSMENT_DELAY_HOURS", "24"))))
        if not history or now - history.created_at < interval or (prior and now - datetime.fromisoformat(prior.response["recorded_at"]) < interval):
            raise api_error(409, "not_due", "This memory check will open after your practice interval.")
    correct = body.selected == activity["answer_index"]
    goals = content.get("learning_objectives") or story.learning_objectives
    db.add(AssessmentEvidence(story_id=story.id, attempt=body.attempt, position=body.index,
        phase=body.phase, response={"question":activity,"learner":learner,"selected":body.selected,
        "correct":correct,"recorded_at":now.isoformat(),"generation_id":str(job.id),
        "objective":goals[0] if len(goals)==1 else None}))
    db.commit()
    return {"correct":correct,"feedback":activity["feedback"]}
