import uuid
from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, String, Uuid, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Mapped, mapped_column

from .models import Base, utcnow


class AdminAudit(Base):
    __tablename__ = "admin_audit"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"))
    target_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"))
    action: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class AdminAccountNotification(Base):
    __tablename__ = "admin_account_notifications"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    target_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    recipient_email: Mapped[str] = mapped_column(String(254))
    changes: Mapped[list[str]] = mapped_column(JSON)
    delivery_status: Mapped[str] = mapped_column(String(16), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    attempted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    delivered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    failure_code: Mapped[str | None] = mapped_column(String(80), nullable=True)


def migrate_admin_schema(engine: Engine) -> None:
    """Extend an existing PostgreSQL install before requests query the new columns."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("SELECT pg_advisory_xact_lock(734931601)"))
        conn.execute(text("""ALTER TABLE users
            ADD COLUMN IF NOT EXISTS role varchar(12) NOT NULL DEFAULT 'user',
            ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
            ADD COLUMN IF NOT EXISTS session_version integer NOT NULL DEFAULT 0,
            ADD COLUMN IF NOT EXISTS last_login_at timestamptz"""))
        conn.execute(text("""DO $$ BEGIN
            IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'users'::regclass AND conname = 'ck_users_role') THEN
                ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('user', 'admin'));
            END IF;
        END $$"""))
