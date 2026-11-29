"""Tables for story generation. New tables only: `stories` is NOT altered.

Story.status (String(20)) is reused for: draft | queued | generating | completed | failed.
"""
import uuid
from datetime import datetime

from sqlalchemy import JSON, BigInteger, Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base
from .models import utcnow

# Pipeline stages reported by n8n, in display order (see docs/N8N_INTEGRATION_CONTRACT.md).
STAGES = ["planning", "script", "characters", "images", "narration", "comic", "video"]

JOB_ACTIVE = ("dispatched", "running")
JOB_TERMINAL = ("completed", "failed", "cancelled")
# cover       : the "Get Curious" picture (one existing scene image)
# scene_image : every generated scene picture, index = scene number (1-based)
# intro_page  : opening pages ("Meet the Characters", "Today's Adventure"), index 1..n. Kept for the video/archive, NOT in the recap.
# comic_page  : ONLY the real story pages, index 1..N in reading order (this is what the recap and the PDF use)
# video       : the finished MP4
ASSET_KINDS = ("cover", "scene_image", "intro_page", "comic_page", "video")
INDEXED_KINDS = ("scene_image", "intro_page", "comic_page")


class GenerationJob(Base):
    """One generation request for one story. A retry increments `attempt` on the same row."""

    __tablename__ = "generation_jobs"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    story_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("stories.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # queued | dispatched | running | completed | failed | cancelled
    status: Mapped[str] = mapped_column(String(20), index=True, default="queued")
    attempt: Mapped[int] = mapped_column(Integer, default=1)
    max_attempts: Mapped[int] = mapped_column(Integer, default=2)

    # {"planning": "completed", "script": "started", ...}  (only stages n8n has actually reported)
    stage_state: Mapped[dict] = mapped_column(JSON, default=dict)
    current_stage: Mapped[str | None] = mapped_column(String(20), nullable=True)
    step_current: Mapped[int | None] = mapped_column(Integer, nullable=True)
    step_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    message: Mapped[str | None] = mapped_column(String(200), nullable=True)

    error_stage: Mapped[str | None] = mapped_column(String(20), nullable=True)
    error_code: Mapped[str | None] = mapped_column(String(40), nullable=True)
    error_message: Mapped[str | None] = mapped_column(String(300), nullable=True)
    retryable: Mapped[bool] = mapped_column(Boolean, default=False)

    result: Mapped[dict | None] = mapped_column(JSON, nullable=True)  # counts/warnings sent on completion
    input_snapshot: Mapped[dict] = mapped_column(JSON, default=dict)  # exactly what was sent to n8n
    n8n_execution_id: Mapped[str | None] = mapped_column(String(64), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    dispatched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_heartbeat_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class JobEvent(Base):
    """Append-only log of the progress callbacks n8n really sent."""

    __tablename__ = "generation_job_events"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    job_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("generation_jobs.id", ondelete="CASCADE"), index=True)
    attempt: Mapped[int] = mapped_column(Integer)
    stage: Mapped[str] = mapped_column(String(20))
    state: Mapped[str] = mapped_column(String(12))  # started | completed
    step_current: Mapped[int | None] = mapped_column(Integer, nullable=True)
    step_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    message: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class StoryAsset(Base):
    """A media file stored on disk for a job. `rel_path` is relative to MEDIA_DIR and never client-supplied."""

    __tablename__ = "story_assets"
    __table_args__ = (UniqueConstraint("job_id", "kind", "page_index", name="uq_asset_job_kind_index"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    job_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("generation_jobs.id", ondelete="CASCADE"), index=True)
    story_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("stories.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))  # see ASSET_KINDS
    page_index: Mapped[int] = mapped_column(Integer, default=0)  # 1-based for INDEXED_KINDS, else 0
    content_type: Mapped[str] = mapped_column(String(40))
    size_bytes: Mapped[int] = mapped_column(BigInteger)
    rel_path: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
