import re
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, field_validator

from .generation_models import STAGES
from .log_safety import redact
from .story_content import clean_story_content
from .story_schemas import StoryOut

Stage = Literal["planning", "script", "characters", "images", "narration", "comic", "video"]
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _clean(v: str | None, limit: int) -> str | None:
    if v is None:
        return None
    v = redact(" ".join(_CONTROL.sub("", v).split()))  # never store key/token-looking text
    return v[:limit] or None  # truncate rather than reject: a long log line must not break a job


# ---------- n8n -> FastAPI ----------

class ProgressIn(BaseModel):
    stage: Stage
    state: Literal["started", "completed"]
    step: int | None = None
    total_steps: int | None = None
    message: str | None = None
    n8n_execution_id: str | None = None

    @field_validator("step", "total_steps")
    @classmethod
    def _non_negative(cls, v: int | None) -> int | None:
        if v is not None and (v < 0 or v > 10000):
            raise ValueError("Step counts must be between 0 and 10000.")
        return v

    @field_validator("message")
    @classmethod
    def _msg(cls, v: str | None) -> str | None:
        return _clean(v, 200)

    @field_validator("n8n_execution_id")
    @classmethod
    def _exec(cls, v: str | None) -> str | None:
        return _clean(v, 64)


class CompleteIn(BaseModel):
    scene_count: int | None = None
    page_count: int | None = None
    video_duration_seconds: float | None = None
    warnings: list[str] = []
    # Story text for the "Get Curious" / recap screens (see story_content.py for the accepted keys).
    content: dict | None = None

    @field_validator("content")
    @classmethod
    def _content(cls, v: dict | None) -> dict | None:
        return clean_story_content(v)  # raises ValueError -> 422 for a non-object or oversized content

    @field_validator("warnings")
    @classmethod
    def _warnings(cls, items: list[str]) -> list[str]:
        out = [c for c in (_clean(w, 200) for w in items[:10]) if c]
        return out


class FailIn(BaseModel):
    stage: Stage | None = None
    code: str = "pipeline_error"
    message: str = "Story generation failed."
    retryable: bool = False

    @field_validator("code")
    @classmethod
    def _code(cls, v: str) -> str:
        if not re.fullmatch(r"[a-z0-9_]{1,40}", v):
            raise ValueError("code must be 1-40 characters of a-z, 0-9 or underscore.")
        return v

    @field_validator("message")
    @classmethod
    def _message(cls, v: str) -> str:
        return _clean(v, 300) or "Story generation failed."


class ExecutionFailIn(BaseModel):
    """Sent by the n8n error handler, which only knows the execution id (not the job id)."""

    execution_id: str
    node: str | None = None
    message: str | None = None

    @field_validator("execution_id")
    @classmethod
    def _exec(cls, v: str) -> str:
        cleaned = _clean(v, 64)
        if not cleaned:
            raise ValueError("execution_id is required.")
        return cleaned

    @field_validator("node")
    @classmethod
    def _node(cls, v: str | None) -> str | None:
        return _clean(v, 80)

    @field_validator("message")
    @classmethod
    def _message(cls, v: str | None) -> str | None:
        return _clean(v, 200)


# ---------- FastAPI -> browser ----------

class StageOut(BaseModel):
    stage: str
    state: str  # pending | started | completed


class AssetOut(BaseModel):
    kind: str
    index: int
    content_type: str
    size_bytes: int


class EventOut(BaseModel):
    stage: str
    state: str
    step: int | None
    total_steps: int | None
    message: str | None
    at: datetime


class JobErrorOut(BaseModel):
    stage: str | None
    code: str | None
    message: str | None
    retryable: bool


class JobOut(BaseModel):
    id: uuid.UUID
    status: str
    attempt: int
    current_stage: str | None
    stages: list[StageOut]
    stages_completed: int
    stages_total: int
    step: int | None
    total_steps: int | None
    message: str | None
    error: JobErrorOut | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
    last_update_at: datetime | None


class GenerateOut(BaseModel):
    job: JobOut
    already_active: bool  # True when the story already had an active job (nothing new was created)


class GenerationStatusOut(BaseModel):
    job: JobOut | None
    events: list[EventOut]
    assets: list[AssetOut]


def job_to_out(job) -> JobOut:
    state = job.stage_state or {}
    stages = [StageOut(stage=s, state=state.get(s, "pending")) for s in STAGES]
    error = None
    if job.status == "failed":
        error = JobErrorOut(stage=job.error_stage, code=job.error_code, message=job.error_message, retryable=job.retryable)
    return JobOut(
        id=job.id,
        status=job.status,
        attempt=job.attempt,
        current_stage=job.current_stage,
        stages=stages,
        stages_completed=sum(1 for s in stages if s.state == "completed"),
        stages_total=len(STAGES),
        step=job.step_current,
        total_steps=job.step_total,
        message=job.message,
        error=error,
        created_at=job.created_at,
        started_at=job.started_at,
        finished_at=job.finished_at,
        last_update_at=job.last_heartbeat_at,
    )


# ---------- Library: history, story experience, media references ----------

class MediaRef(BaseModel):
    index: int
    url: str
    content_type: str
    size_bytes: int


class VideoRef(BaseModel):
    url: str  # inline playback (supports Range requests)
    download_url: str  # same file as an attachment
    content_type: str
    size_bytes: int


class StoryAssetsOut(BaseModel):
    cover: MediaRef | None
    scene_images: list[MediaRef]
    intro_pages: list[MediaRef]  # kept for the archive/video; NOT part of the recap
    comic_pages: list[MediaRef]  # story pages only, reading order
    video: VideoRef | None
    pdf_url: str | None  # PDF of comic_pages only


class ExperienceOut(BaseModel):
    story: StoryOut
    completed_at: datetime | None
    cover_preview_url: str | None = None
    curious_image_url: str | None  # cover, else first scene image, else null (never invented)
    content: dict | None  # curiosity_question, final_answer, key_facts, ... exactly as n8n reported; may be null
    warnings: list[str]
    assets: StoryAssetsOut


class HistoryItemOut(BaseModel):
    story: StoryOut
    completed_at: datetime | None
    cover_url: str | None
    cover_preview_url: str | None = None
    has_video: bool
    page_count: int


class HistoryOut(BaseModel):
    items: list[HistoryItemOut]
    total: int
