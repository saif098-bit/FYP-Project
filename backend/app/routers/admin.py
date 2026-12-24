import uuid
from datetime import date, timedelta
from typing import Annotated, Literal
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, StrictBool
from sqlalchemy import delete, func, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, aliased

from ..admin_models import AdminAccountNotification, AdminAudit
from ..admin_queries import (analytics, completed_stories_by_user, count, date_filters, event_view, job_view, jobs_query, overview, paged,
                             recent_jobs, story_view, user_view)
from ..database import SessionLocal, get_db
from ..emailer import EmailDeliveryError, send_admin_account_change_email
from ..generation_media import allowed_types, resolve_asset_path
from ..generation_models import STAGES, GenerationJob, JobEvent, StoryAsset
from ..generation_settings import gen_settings
from ..models import OtpCode, Story, User, utcnow
from ..schemas import AdminUserPasswordResetIn, AdminUserUpdateIn
from ..security import hash_password, verify_password
from ..story_content import clean_story_content
from .auth import api_error, get_current_user, require_csrf_header
from .library import _find_asset, _job_assets, _latest_completed_job


PRIVATE = {"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"}


def require_admin(response: Response, user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise api_error(403, "admin_required", "Administrator access is required.")
    response.headers.update(PRIVATE)
    return user


router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin), Depends(require_csrf_header)])
DB = Annotated[Session, Depends(get_db)]
Page = Annotated[int, Query(ge=1, le=100000)]
Size = Annotated[int, Query(ge=1, le=100)]
Search = Annotated[str, Query(max_length=150)]
StoryStatus = Literal["draft", "queued", "generating", "completed", "failed"]
JobStatus = Literal["queued", "dispatched", "running", "completed", "failed", "cancelled"]
AccountStatus = Literal["active", "inactive", "unverified"]
Stage = Literal["planning", "characters", "script", "images", "comic", "narration", "video"]


def period(column, start, end):
    if start and end and start > end:
        raise api_error(422, "invalid_date_range", "The start date must be on or before the end date.")
    return tuple(date_filters(column, start, end))


def listing(items, total, page, size):
    return {"items": items, "total": total, "page": page, "page_size": size}


def found(value):
    if value is None:
        raise api_error(404, "not_found", "That record was not found.")
    return value


def _queue_account_notification(db: Session, user: User, recipient: str | None, changes: list[str]):
    if not recipient:
        return None
    notification = AdminAccountNotification(
        target_id=user.id,
        recipient_email=recipient,
        changes=changes,
        delivery_status="pending",
        created_at=utcnow(),
    )
    db.add(notification)
    return notification


def _deliver_account_notification(db: Session, notification: AdminAccountNotification | None):
    if notification is None:
        return {"status": "not_sent", "reason": "no_verified_contact"}
    if notification.delivery_status != "pending":
        return {"status": notification.delivery_status}

    notification.delivery_status = "sending"
    notification.attempted_at = utcnow()
    db.commit()
    try:
        target = db.get(User, notification.target_id) if notification.target_id else None
        send_admin_account_change_email(
            notification.recipient_email,
            target.name if target else "there",
            notification.changes,
            notification.created_at,
        )
    except EmailDeliveryError as exc:
        notification.delivery_status = "failed"
        notification.failure_code = type(exc).__name__
        db.commit()
        return {"status": "failed", "reason": "delivery_failed"}
    notification.delivery_status = "sent"
    notification.delivered_at = utcnow()
    db.commit()
    return {"status": "sent"}


def dispatch_pending_account_notifications() -> None:
    with SessionLocal() as db:
        notification_ids = list(db.scalars(
            select(AdminAccountNotification.id)
            .where(AdminAccountNotification.delivery_status == "pending")
            .order_by(AdminAccountNotification.created_at)
        ))
        for notification_id in notification_ids:
            notification = db.scalar(
                select(AdminAccountNotification)
                .where(AdminAccountNotification.id == notification_id)
                .with_for_update(skip_locked=True)
            )
            if notification and notification.delivery_status == "pending":
                _deliver_account_notification(db, notification)


@router.get("/overview")
def dashboard(db: DB, days: Annotated[int, Query(ge=7, le=30)] = 14):
    return overview(db, days)


@router.get("/notifications")
def notifications(db: DB):
    conditions = (GenerationJob.status == "failed", GenerationJob.finished_at >= utcnow() - timedelta(days=7))
    return {"count": count(db, GenerationJob, *conditions), "items": recent_jobs(db, *conditions, limit=4)}


@router.get("/users")
def users(db: DB, q: Search = "", status: AccountStatus | None = None, start: date | None = None,
          end: date | None = None, page: Page = 1, size: Size = 20):
    conditions = list(period(User.created_at, start, end))
    if q.strip():
        conditions.append(or_(User.name.icontains(q.strip(), autoescape=True), User.email.icontains(q.strip(), autoescape=True)))
    if status == "inactive":
        conditions.append(User.is_active.is_(False))
    elif status:
        conditions.extend((User.is_active.is_(True), User.is_verified.is_(status == "active")))
    rows, total = paged(db, select(User, completed_stories_by_user()).where(*conditions)
                        .order_by(User.created_at.desc(), User.id.desc()), page, size)
    return listing([user_view(*row) for row in rows], total, page, size)


@router.get("/users/{user_id}")
def user_detail(user_id: uuid.UUID, db: DB):
    user = found(db.get(User, user_id))
    story_counts = dict(db.execute(select(Story.status, func.count()).where(Story.user_id == user.id)
                                   .group_by(Story.status)).all())
    job_counts = dict(db.execute(select(GenerationJob.status, func.count()).where(GenerationJob.user_id == user.id)
                                 .group_by(GenerationJob.status)).all())
    return {"user": user_view(user, story_counts.get("completed", 0)), "story_counts": story_counts,
            "job_counts": job_counts, "recent_jobs": recent_jobs(db, GenerationJob.user_id == user.id)}


@router.put("/users/{user_id}")
def update_user(user_id: uuid.UUID, body: AdminUserUpdateIn, db: DB, admin: User = Depends(require_admin)):
    user = found(db.scalar(select(User).where(User.id == user_id).with_for_update()))
    if user.role == "admin":
        raise api_error(409, "protected_account", "Administrator accounts are managed from the server shell.")
    if db.scalar(select(User.id).where(User.email == body.email, User.id != user.id)):
        raise api_error(409, "email_exists", "Another account already uses this email address.")

    email_changed = user.email != body.email
    changed = email_changed or user.name != body.name
    if not changed:
        return {**user_view(user, count(db, Story, Story.user_id == user.id, Story.status == "completed")),
                "notification": {"status": "not_sent", "reason": "no_changes"}}

    old_email = user.email
    old_name = user.name
    was_verified = user.is_verified
    changes = []
    if old_name != body.name:
        changes.append(f"Name changed from {old_name} to {body.name}.")
    if email_changed:
        changes.append(f"Email address changed from {old_email} to {body.email}.")
    recipient = old_email if email_changed and was_verified else user.email if was_verified else None
    notification = _queue_account_notification(db, user, recipient, changes)
    user.name = body.name
    user.email = body.email
    if email_changed:
        user.is_verified = False
        user.verified_at = None
        user.session_version += 1
        db.execute(delete(OtpCode).where(OtpCode.email.in_((old_email, body.email))))
    db.add(AdminAudit(actor_id=admin.id, target_id=user.id, action="account_updated"))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise api_error(409, "email_exists", "Another account already uses this email address.")
    delivery = _deliver_account_notification(db, notification)
    return {**user_view(user, count(db, Story, Story.user_id == user.id, Story.status == "completed")),
            "notification": delivery}


@router.post("/users/{user_id}/password")
def reset_user_password(user_id: uuid.UUID, body: AdminUserPasswordResetIn, db: DB, admin: User = Depends(require_admin)):
    user = found(db.scalar(select(User).where(User.id == user_id).with_for_update()))
    if user.role == "admin":
        raise api_error(409, "protected_account", "Administrator accounts are managed from the server shell.")
    if verify_password(body.password, user.password_hash):
        raise api_error(422, "password_unchanged", "Choose a different password.")
    notification = _queue_account_notification(
        db,
        user,
        user.email if user.is_verified else None,
        ["Password changed by an administrator. The new password is not included."],
    )
    user.password_hash = hash_password(body.password)
    user.session_version += 1
    db.execute(delete(OtpCode).where(OtpCode.email == user.email))
    db.add(AdminAudit(actor_id=admin.id, target_id=user.id, action="password_reset"))
    db.commit()
    delivery = _deliver_account_notification(db, notification)
    return {"message": "Password reset. The user must sign in again.", "notification": delivery}


class AccountUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    active: StrictBool


@router.put("/users/{user_id}/status")
def update_user_status(user_id: uuid.UUID, body: AccountUpdate, db: DB, admin: User = Depends(require_admin)):
    user = found(db.scalar(select(User).where(User.id == user_id).with_for_update()))
    if user.id == admin.id or user.role == "admin":
        raise api_error(409, "protected_account", "Administrator accounts are managed from the server shell.")
    notification = None
    if user.is_active != body.active:
        status_text = "enabled" if body.active else "deactivated"
        notification = _queue_account_notification(
            db,
            user,
            user.email if user.is_verified else None,
            [f"Account access was {status_text} by an administrator."],
        )
        user.is_active = body.active
        user.session_version += 1
        db.add(AdminAudit(actor_id=admin.id, target_id=user.id, action="account_activated" if body.active else "account_deactivated"))
        db.commit()
    delivery = _deliver_account_notification(db, notification) if notification else {
        "status": "not_sent", "reason": "no_changes",
    }
    return {**user_view(user, count(db, Story, Story.user_id == user.id, Story.status == "completed")),
            "notification": delivery}


@router.get("/stories")
def stories(db: DB, q: Search = "", owner: Search = "", user_id: uuid.UUID | None = None, topic: Search = "",
            age: Literal["5-7", "7-11"] | None = None, status: StoryStatus | None = None,
            start: date | None = None, end: date | None = None, page: Page = 1, size: Size = 20):
    query = select(Story, User).join(User, User.id == Story.user_id).where(*period(Story.created_at, start, end))
    if q.strip():
        query = query.where(Story.title.icontains(q.strip(), autoescape=True))
    if owner.strip():
        query = query.where(or_(User.name.icontains(owner.strip(), autoescape=True), User.email.icontains(owner.strip(), autoescape=True)))
    if topic.strip():
        query = query.where(Story.topic.icontains(topic.strip(), autoescape=True))
    for column, value in ((Story.user_id, user_id), (Story.age_group, age), (Story.status, status)):
        if value is not None:
            query = query.where(column == value)
    rows, total = paged(db, query.order_by(Story.created_at.desc(), Story.id.desc()), page, size)
    return listing([story_view(*row) for row in rows], total, page, size)


@router.get("/stories/{story_id}")
def story_detail(story_id: uuid.UUID, db: DB):
    row = found(db.execute(select(Story, User).join(User, User.id == Story.user_id).where(Story.id == story_id)).first())
    story, owner = row
    job = _latest_completed_job(db, story)
    generated = (job.result or {}).get("content") if job else None
    content = clean_story_content(generated) if isinstance(generated, dict) else None
    return {"story": story_view(story, owner), "objectives": story.learning_objectives or [], "notes": story.notes,
            "content": content, "assets": [{"kind": asset.kind, "index": asset.page_index, "size": asset.size_bytes,
                "path": f"/admin/stories/{story.id}/media/{asset.kind}?index={asset.page_index}"}
                for asset in (_job_assets(db, story, job) if job else [])],
            "recent_jobs": recent_jobs(db, GenerationJob.story_id == story.id)}


@router.get("/stories/{story_id}/media/{kind}")
def story_media(story_id: uuid.UUID, kind: str, db: DB, index: Annotated[int, Query(ge=0, le=999)] = 0):
    story = found(db.get(Story, story_id))
    job = found(_latest_completed_job(db, story))
    asset = found(_find_asset(db, story, job, kind, index))
    if storage.cloud(asset) and asset.content_type in allowed_types(asset.kind):
        return storage.redirect(asset)
    path = resolve_asset_path(gen_settings.media_root, asset.rel_path)
    if path is None or not path.is_file() or asset.content_type not in allowed_types(asset.kind):
        raise api_error(404, "media_unavailable", "That media file is unavailable.")
    return FileResponse(path, media_type=asset.content_type, headers=PRIVATE)


@router.get("/generations")
def generations(db: DB, q: Search = "", status: JobStatus | None = None, stage: Stage | None = None,
                user_id: uuid.UUID | None = None, start: date | None = None, end: date | None = None,
                page: Page = 1, size: Size = 20):
    query = jobs_query().where(*period(GenerationJob.created_at, start, end))
    if q.strip():
        query = query.where(or_(Story.title.icontains(q.strip(), autoescape=True), User.name.icontains(q.strip(), autoescape=True),
                                User.email.icontains(q.strip(), autoescape=True), GenerationJob.n8n_execution_id == q.strip()))
    if status:
        query = query.where(GenerationJob.status == status)
    if user_id is not None:
        query = query.where(GenerationJob.user_id == user_id)
    if stage:
        query = query.where(or_(GenerationJob.current_stage == stage, GenerationJob.error_stage == stage,
            select(JobEvent.id).where(JobEvent.job_id == GenerationJob.id, JobEvent.stage == stage).exists()))
    rows, total = paged(db, query.order_by(GenerationJob.created_at.desc(), GenerationJob.id.desc()), page, size)
    return listing([job_view(*row) for row in rows], total, page, size)


@router.get("/generations/{job_id}")
def generation_detail(job_id: uuid.UUID, db: DB):
    row = found(db.execute(jobs_query().where(GenerationJob.id == job_id)).first())
    events = db.scalars(select(JobEvent).where(JobEvent.job_id == job_id).order_by(JobEvent.created_at.desc()).limit(100))
    return {"job": job_view(*row), "stages": STAGES, "events": [event_view(event) for event in events]}


@router.get("/analytics")
def content_analytics(db: DB):
    return analytics(db)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def n8n_health():
    from ..config import settings
    if settings.cloud_library:
        from ..worker_bridge import ready
        return "ready" if ready() else "unavailable"
    if not gen_settings.dispatch_configured:
        return "not_configured"
    url = urlsplit(gen_settings.n8n_webhook_url)
    if url.scheme not in ("http", "https") or not url.hostname or url.username or url.password:
        return "unavailable"
    try:
        with build_opener(NoRedirect()).open(Request(f"{url.scheme}://{url.netloc}/healthz/readiness"), timeout=2) as response:
            return "ready" if response.status == 200 else "unavailable"
    except HTTPError as error:
        return "unsupported" if error.code in (401, 403, 404) else "unavailable"
    except (URLError, OSError, ValueError):
        return "unavailable"


@router.get("/system")
def system(db: DB):
    db.execute(text("SELECT 1"))
    last_callback = db.scalar(select(func.max(JobEvent.created_at)))
    return {"backend": "ready", "database": "ready", "workflow": n8n_health(), "checked_at": utcnow(),
            "last_callback": last_callback, "running": count(db, GenerationJob, GenerationJob.status.in_(("dispatched", "running"))),
            "queued": count(db, GenerationJob, GenerationJob.status == "queued"), "recent_failures": recent_jobs(db, GenerationJob.status == "failed")}


@router.get("/logs")
def logs(db: DB, source: Literal["admin", "workflow"] = "admin", page: Page = 1, size: Size = 20):
    if source == "workflow":
        rows, total = paged(db, select(JobEvent, Story.title).join(GenerationJob, GenerationJob.id == JobEvent.job_id)
            .join(Story, Story.id == GenerationJob.story_id).order_by(JobEvent.created_at.desc(), JobEvent.id.desc()), page, size)
        return listing([{**event_view(event), "job_id": event.job_id, "title": title} for event, title in rows], total, page, size)
    actor, target = aliased(User), aliased(User)
    rows, total = paged(db, select(AdminAudit, actor.name, target.name)
        .outerjoin(actor, actor.id == AdminAudit.actor_id).outerjoin(target, target.id == AdminAudit.target_id)
        .order_by(AdminAudit.created_at.desc(), AdminAudit.id.desc()), page, size)
    return listing([{"id": entry.id, "action": entry.action, "created_at": entry.created_at, "actor": actor_name,
                     "target": target_name, "target_id": entry.target_id} for entry, actor_name, target_name in rows], total, page, size)

from .. import cloud_media as storage
from pathlib import Path
import os, shutil, tempfile

@router.get("/storage/usage")
def storage_usage(db: DB):
    local = db.scalar(select(func.sum(StoryAsset.size_bytes)).where(~StoryAsset.rel_path.like("r2/%"))) or 0
    try:
        used=storage.usage() if storage.bucket else None
    except Exception:
        used=None
    root=gen_settings.media_root
    return {"used":used,"local":local,"limit":storage.limit,
            "free":shutil.disk_usage(root if root.exists() else root.parent).free}

@router.get("/storage")
def storage_index(db: DB):
    rows=db.execute(select(Story,User).join(User,User.id==Story.user_id)
                    .where(Story.id.in_(select(StoryAsset.story_id))).order_by(Story.created_at)).all()
    stats={}
    for sid,path,size in db.execute(select(StoryAsset.story_id,StoryAsset.rel_path,StoryAsset.size_bytes)):
        key="cloud" if path.startswith("r2/") else "local"
        stats.setdefault(sid,dict(cloud=0,local=0))[key]+=size
    transfers={sid:(bool(cleanup),state) for sid,cleanup,state in db.execute(
        select(GenerationJob.story_id,GenerationJob.result["cloud_cleanup_pending"].as_boolean(),
               GenerationJob.result["r2_state"].as_string())
        .where(GenerationJob.status=="completed").order_by(GenerationJob.created_at))}
    return [dict(**story_view(s,u),**stats[s.id],pending=transfers.get(s.id,(False,None))[0],
                 transfer=transfers.get(s.id,(False,None))[1]) for s,u in rows if s.id in stats]

class StorageAction(BaseModel):
    confirm: str

def clean_remote(s):
    root=storage.prefix+f"{s.user_id}/{s.id}/"
    client=storage.client()
    for _ in range(100):
        batch=client.list_objects_v2(Bucket=storage.bucket,Prefix=root,MaxKeys=500).get("Contents",[])
        if not batch:
            storage.cache.clear()
            return
        keys=[{"Key":o["Key"]} for o in batch if o["Key"].startswith(root)]
        if len(keys)!=len(batch) or client.delete_objects(Bucket=storage.bucket,Delete={"Objects":keys}).get("Errors"):
            break
    raise IOError("Unable to finish cleanup")

def locked_storage(db,sid):
    s=found(db.scalar(select(Story).where(Story.id==sid).with_for_update()))
    if s.status in ("queued","generating"):
        raise api_error(409,"busy","Wait for generation to finish.")
    assets=db.scalars(select(StoryAsset).where(StoryAsset.story_id==sid)).all()
    if not assets or any(a.user_id!=s.user_id for a in assets):
        raise api_error(409,"no_assets","No eligible media.")
    return s,assets

@router.post("/storage/{sid}/archive")
def archive_story(sid:uuid.UUID,body:StorageAction,db:DB,admin:User=Depends(require_admin)):
    from ..config import settings
    if settings.cloud_library:
        raise api_error(503, "archive_offline", "Local archiving requires the desktop worker.")
    s,assets=locked_storage(db,sid)
    job=found(_latest_completed_job(db,s))
    remote=[a for a in assets if storage.cloud(a)]
    if body.confirm!=str(s.id) or not (remote or (job.result or {}).get("cloud_cleanup_pending")):
        raise api_error(409,"invalid_archive","Refresh and select a cloud story.")
    root=gen_settings.media_root
    root.mkdir(parents=True,exist_ok=True)
    if shutil.disk_usage(root).free<sum(a.size_bytes for a in remote)+500_000_000:
        raise api_error(409,"disk_full","Free space on the archive drive first.")
    try:
        for a in remote:
            dest=storage.local(a)
            dest.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
                tmp=Path(temp)/"verified"
                storage.fetch(a,tmp)
                os.replace(tmp,dest)
            a.rel_path=storage.rel(a)
        job.result={**(job.result or {}),"cloud_cleanup_pending":True,"r2_state":"archived"}
        db.add(AdminAudit(actor_id=admin.id,target_id=s.user_id,action="story_archived"))
        db.commit()
    except Exception:
        db.rollback()
        raise api_error(503,"archive_failed","Archive verification failed. Cloud originals retained.")
    try:
        s,assets=locked_storage(db,sid)
        for a in assets:
            if storage.cloud(a): raise IOError()
            if a.job_id==job.id:
                p=storage.local(a)
                h=storage.client().list_objects_v2(Bucket=storage.bucket,Prefix=storage.ref(a)["Key"],MaxKeys=1)
                if not p.is_file() or p.stat().st_size!=a.size_bytes: raise IOError()
                if any(o["Key"]==storage.ref(a)["Key"] for o in h.get("Contents",[])):
                    if storage.digest(p)!=storage.client().head_object(**storage.ref(a))["Metadata"]["sha256"]: raise IOError()
        clean_remote(s)
        job.result={**job.result,"cloud_cleanup_pending":False}
        db.commit()
    except Exception:
        raise api_error(503,"cleanup_pending","Local copy saved. Retry cloud cleanup from Storage.")
    return {"message":"Archived and verified. The owner retains access."}

@router.delete("/storage/{sid}")
def purge_story(sid:uuid.UUID,body:StorageAction,db:DB,admin:User=Depends(require_admin)):
    s,assets=locked_storage(db,sid)
    if body.confirm!="DELETE "+str(s.id):
        raise api_error(409,"confirm","Confirm the selected story first.")
    root=gen_settings.media_root.resolve()
    folder=root/str(s.user_id)/str(s.id)
    if folder.resolve()!=folder or folder.is_symlink():
        raise api_error(409,"unsafe","Invalid archive path.")
    try:
        if storage.bucket:
            clean_remote(s)
        elif any(storage.cloud(a) for a in assets):
            raise IOError()
        if folder.exists():
            shutil.rmtree(folder)
        if folder.exists(): raise IOError()
    except Exception:
        raise api_error(503,"purge_pending","Deletion incomplete. Retry this story to finish cleanup.")
    db.add(AdminAudit(actor_id=admin.id,target_id=s.user_id,action="story_deleted"))
    db.delete(s)
    db.commit()
    return {"message":"Story and its stored media permanently deleted."}
