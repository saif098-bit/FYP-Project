"""Read side of the story library: history, the guided story experience, authenticated media and PDF.

Every query is filtered by the signed-in user's id taken from the session cookie (never from the URL), and by
the story id. A story or file that belongs to someone else is indistinguishable from one that does not exist (404).
Only assets of the story's latest COMPLETED job are served, so a half-finished or failed run is never shown.
"""
import logging
import uuid

from fastapi import Request, Response, APIRouter, Depends, Query
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session, load_only

from .. import pdf_builder
from ..database import get_db
from ..generation_media import resolve_asset_path, safe_download_name
from ..generation_models import ASSET_KINDS, GenerationJob, StoryAsset
from ..generation_schemas import (
    ExperienceOut,
    HistoryItemOut,
    HistoryOut,
    MediaRef,
    StoryAssetsOut,
    VideoRef,
)
from ..generation_settings import gen_settings
from ..models import Story, User
from ..story_schemas import StoryOut
from .auth import api_error, get_current_user, require_csrf_header
from .stories import get_owned_story

log = logging.getLogger("storyspark.library")

router = APIRouter(prefix="/stories", tags=["library"], dependencies=[Depends(require_csrf_header)])
history_router = APIRouter(prefix="/history", tags=["library"], dependencies=[Depends(require_csrf_header)])

# Files are private to the signed-in user: browsers may keep them but must revalidate (which re-runs the auth check).
_PRIVATE = {"Cache-Control": "private, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff"}


def _media_url(story_id: uuid.UUID, kind: str, index: int = 0, download: bool = False) -> str:
    url = f"/api/stories/{story_id}/media/{kind}"
    params = []
    if index:
        params.append(f"index={index}")
    if download:
        params.append("download=1")
    return url + ("?" + "&".join(params) if params else "")


def _latest_completed_job(db: Session, story: Story) -> GenerationJob | None:
    return db.scalar(
        select(GenerationJob)
        .where(
            GenerationJob.story_id == story.id,
            GenerationJob.user_id == story.user_id,
            GenerationJob.status == "completed",
        )
        .order_by(GenerationJob.created_at.desc(), GenerationJob.id.desc())
        .limit(1)
    )


def _job_assets(db: Session, story: Story, job: GenerationJob) -> list[StoryAsset]:
    return list(
        db.scalars(
            select(StoryAsset)
            .where(
                StoryAsset.job_id == job.id,
                StoryAsset.story_id == story.id,
                StoryAsset.user_id == story.user_id,
            )
            .order_by(StoryAsset.kind, StoryAsset.page_index)
        ).all()
    )


def _ref(story_id: uuid.UUID, a: StoryAsset) -> MediaRef:
    return MediaRef(
        index=a.page_index,
        url=_media_url(story_id, a.kind, a.page_index),
        content_type=a.content_type,
        size_bytes=a.size_bytes,
    )


def _build_assets(story: Story, assets: list[StoryAsset]) -> StoryAssetsOut:
    by_kind: dict[str, list[StoryAsset]] = {k: [] for k in ASSET_KINDS}
    for a in assets:
        if a.kind in by_kind:
            by_kind[a.kind].append(a)
    cover = by_kind["cover"][0] if by_kind["cover"] else None
    video = by_kind["video"][0] if by_kind["video"] else None
    pages = by_kind["comic_page"]
    return StoryAssetsOut(
        cover=_ref(story.id, cover) if cover else None,
        scene_images=[_ref(story.id, a) for a in by_kind["scene_image"]],
        intro_pages=[_ref(story.id, a) for a in by_kind["intro_page"]],
        comic_pages=[_ref(story.id, a) for a in pages],
        video=VideoRef(
            url=_media_url(story.id, "video"),
            download_url=_media_url(story.id, "video", download=True),
            content_type=video.content_type,
            size_bytes=video.size_bytes,
        )
        if video
        else None,
        pdf_url=f"/api/stories/{story.id}/comic.pdf" if pages else None,
    )


# ---------------- History ----------------

@history_router.get("", response_model=HistoryOut)
def list_history(
    response: Response,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0, le=100000),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """The signed-in user's stories that were sent for generation (running, failed or completed), newest first.
    Only completed ones carry a cover, a page count and a video; drafts that were never generated stay in My Stories."""
    from ..cloud_media import cover_preview
    response.headers["Cache-Control"] = "private, no-store"
    has_job = select(GenerationJob.id).where(GenerationJob.story_id == Story.id, GenerationJob.user_id == user.id).exists()
    where = (Story.user_id == user.id, Story.language == "en", has_job)
    total = db.scalar(select(func.count()).select_from(Story).where(*where)) or 0
    stories = db.scalars(select(Story).where(*where).order_by(Story.created_at.desc()).limit(limit).offset(offset)).all()
    if not stories:
        return HistoryOut(items=[], total=total)

    ids = [s.id for s in stories]
    jobs: dict[uuid.UUID, GenerationJob] = {}
    for j in db.scalars(
        select(GenerationJob).options(load_only(GenerationJob.id, GenerationJob.story_id, GenerationJob.finished_at))
        .where(GenerationJob.story_id.in_(ids), GenerationJob.user_id == user.id, GenerationJob.status == "completed")
        .order_by(GenerationJob.created_at.asc(), GenerationJob.id.asc())
    ):
        jobs[j.story_id] = j  # ascending order: the newest completed job overwrites older ones
    assets_by_job: dict[uuid.UUID, list[StoryAsset]] = {}
    if jobs:
        for a in db.scalars(
            select(StoryAsset).where(
                StoryAsset.job_id.in_([j.id for j in jobs.values()]),
                StoryAsset.user_id == user.id,
                StoryAsset.kind.in_(("cover", "scene_image", "comic_page", "video")),
            )
        ):
            if a.story_id in jobs and jobs[a.story_id].id == a.job_id:
                assets_by_job.setdefault(a.job_id, []).append(a)

    items = []
    for s in stories:
        job = jobs.get(s.id)
        assets = assets_by_job.get(job.id, []) if job else []
        cover = next((a for a in assets if a.kind == "cover"), None)
        if cover is None:
            scenes = sorted((a for a in assets if a.kind == "scene_image"), key=lambda a: a.page_index)
            cover = scenes[0] if scenes else None
        items.append(
            HistoryItemOut(
                story=StoryOut.model_validate(s),
                completed_at=job.finished_at if job else None,
                cover_preview_url=cover_preview(cover),
                cover_url=_media_url(s.id, cover.kind, cover.page_index) if cover else None,
                has_video=any(a.kind == "video" for a in assets),
                page_count=sum(1 for a in assets if a.kind == "comic_page"),
            )
        )
    return HistoryOut(items=items, total=total)


# ---------------- One story ----------------

@router.get("/{story_id}/experience", response_model=ExperienceOut)
def get_experience(story_id: str, response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Everything the guided screens need, read from the database/disk only (n8n is not involved)."""
    story = get_owned_story(db, user, story_id)
    job = _latest_completed_job(db, story)
    if not job:
        raise api_error(404, "not_generated", "This story has not been generated yet.")
    from ..cloud_media import cover_preview
    response.headers["Cache-Control"] = "private, no-store"
    files = _job_assets(db, story, job)
    assets = _build_assets(story, files)
    picture = next((a for a in files if a.kind in ("cover", "scene_image")), None)
    result = job.result or {}
    curious = assets.cover or (assets.scene_images[0] if assets.scene_images else None)
    return ExperienceOut(
        story=StoryOut.model_validate(story),
        completed_at=job.finished_at,
        cover_preview_url=cover_preview(picture),
        curious_image_url=curious.url if curious else None,
        content=result.get("content"),
        warnings=list(result.get("warnings") or []),
        assets=assets,
    )


def _find_asset(db: Session, story: Story, job: GenerationJob, kind: str, index: int) -> StoryAsset | None:
    return db.scalar(
        select(StoryAsset).where(
            StoryAsset.job_id == job.id,
            StoryAsset.story_id == story.id,
            StoryAsset.user_id == story.user_id,
            StoryAsset.kind == kind,
            StoryAsset.page_index == index,
        )
    )


@router.get("/{story_id}/media/{kind}")
def get_media(
    request: Request,
    story_id: str,
    kind: str,
    index: int = Query(0, ge=0, le=999),
    download: bool = Query(False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Serve one stored file. Video supports HTTP Range (seeking). `download=1` forces a save-as."""
    not_found = api_error(404, "not_found", "File not found.")
    story = get_owned_story(db, user, story_id)
    if kind not in ASSET_KINDS:
        raise not_found
    job = _latest_completed_job(db, story)
    asset = _find_asset(db, story, job, kind, index) if job else None
    if not asset:
        raise not_found
    from .. import cloud_media as storage
    if storage.cloud(asset):
        label = kind if kind in ("video","cover") else f"{kind.replace('_','-')}-{index}"
        filename = safe_download_name(story.title, f"-{label}{storage.local(asset).suffix}") if download else None
        if download and request.headers.get("range")=="bytes=0-0":
            from fastapi import Response
            with storage.client().get_object(**storage.ref(asset),Range="bytes=0-0")["Body"] as data:
                return Response(data.read(),206,headers={**_PRIVATE,"Content-Range":f"bytes 0-0/{asset.size_bytes}"},media_type=asset.content_type)
        return storage.redirect(asset,filename)
    path = resolve_asset_path(gen_settings.media_root, asset.rel_path)
    if path is None or not path.is_file():
        log.error("asset %s is in the database but missing on disk (story %s, %s)", asset.id, story.id, kind)
        raise api_error(404, "file_missing", "This file is no longer available on the server.")
    filename = None
    if download:
        suffix = {"video": ".mp4"}.get(kind, path.suffix)
        label = kind if kind in ("video", "cover") else f"{kind.replace('_', '-')}-{index}"
        filename = safe_download_name(story.title, f"-{label}{suffix}")
    return FileResponse(path, media_type=asset.content_type, filename=filename, headers=_PRIVATE)


@router.get("/{story_id}/comic.pdf")
def get_comic_pdf(story_id: str, request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """PDF of the real story pages only (kind comic_page). Opening pages are never included."""
    story = get_owned_story(db, user, story_id)
    job = _latest_completed_job(db, story)
    pages = (
        db.scalars(
            select(StoryAsset)
            .where(
                StoryAsset.job_id == job.id,
                StoryAsset.story_id == story.id,
                StoryAsset.user_id == story.user_id,
                StoryAsset.kind == "comic_page",
            )
            .order_by(StoryAsset.page_index)
        ).all()
        if job
        else []
    )
    if not pages:
        raise api_error(404, "no_pages", "This story has no comic pages.")
    from .. import cloud_media as storage
    from ..config import settings
    if settings.cloud_library:
        if not all(storage.cloud(page) for page in pages):
            raise api_error(503, "cloud_media_unavailable", "This comic is awaiting its cloud copy.")
        from fastapi.responses import RedirectResponse
        name = safe_download_name(story.title, "-comic.pdf")
        params = {"Bucket": storage.bucket,
                  "Key": storage.prefix + f"{story.user_id}/{story.id}/{job.id}/comic.pdf"}
        if request.headers.get("range") == "bytes=0-0":
            from botocore.exceptions import ClientError
            from fastapi import Response
            try:
                obj = storage.client().get_object(**params, Range="bytes=0-0")
                with obj["Body"] as body:
                    return Response(body.read(), 206, media_type="application/pdf", headers={
                        **_PRIVATE, "Content-Range": obj["ContentRange"]})
            except ClientError:
                raise api_error(404, "file_missing", "This comic PDF is not available.")
        url = storage.client().generate_presigned_url("get_object", Params={
            **params, "ResponseContentDisposition": f'attachment; filename="{name}"',
        }, ExpiresIn=900)
        return RedirectResponse(url, headers={"Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer"})
    from starlette.background import BackgroundTask
    import tempfile
    temp=tempfile.TemporaryDirectory()
    try:
        paths=storage.stage_pdf(pages,temp.name)
    except Exception:
        temp.cleanup()
        raise api_error(503,"page_unavailable","Could not retrieve all comic pages.")
    try:
        infos = pdf_builder.inspect_pages(paths)  # validate everything BEFORE sending the first byte
    except pdf_builder.PdfBuildError as exc:
        log.error("PDF build refused for story %s: %s", story.id, exc)
        raise api_error(409, "pdf_unavailable", "The PDF could not be created from the stored pages.")
    name = safe_download_name(story.title, "-comic.pdf")
    headers = {**_PRIVATE, "Content-Disposition": f'attachment; filename="{name}"'}
    return StreamingResponse(pdf_builder.iter_pdf(infos, title=story.title), media_type="application/pdf", headers=headers, background=BackgroundTask(temp.cleanup))
