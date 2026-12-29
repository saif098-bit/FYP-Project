"""Private, verified cloud objects. Existing unprefixed relative paths stay local."""
import os, hashlib, logging, shutil, tempfile, threading, time
from functools import lru_cache
from pathlib import Path
from sqlalchemy import select, text
from .generation_settings import gen_settings
from .generation_media import resolve_asset_path
from .generation_models import StoryAsset
from .routers.auth import api_error

bucket = os.getenv("R2_BUCKET")
prefix = "lernova/v1/"
limit = 9_000_000_000
log = logging.getLogger("lernova.storage")
cache = {}
mutex = threading.Lock()

@lru_cache
def client():
    import boto3
    from botocore.config import Config
    return boto3.client("s3", endpoint_url=os.environ["R2_ENDPOINT"], region_name="auto",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"], aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        config=Config(signature_version="s3v4", request_checksum_calculation="when_required",
                      connect_timeout=5, read_timeout=40, retries={"max_attempts":2}))

def usage(fresh=False):
    with mutex:
        if not fresh and cache.get("until",0)>time.monotonic():
            return cache["bytes"]
        pages=client().get_paginator("list_objects_v2").paginate(Bucket=bucket)
        size=sum(o["Size"] for page in pages for o in page.get("Contents",[]))
        cache.update(until=time.monotonic()+60,bytes=size)
        return size

def cloud(a):
    return a.rel_path.startswith("r2/")

def rel(a):
    r=a.rel_path.removeprefix("r2/")
    if not r.startswith(f"{a.user_id}/{a.story_id}/{a.job_id}/") or len(r.split("/"))!=4 or "\\" in r or not Path(r).suffix:
        raise ValueError("Invalid media reference")
    return r

def local(a):
    path=resolve_asset_path(gen_settings.media_root,rel(a))
    if path is None or path.is_symlink():
        raise ValueError("Invalid local path")
    return path

def ref(a):
    return dict(Bucket=bucket, Key=prefix+rel(a))

def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()

def fetch(a,path):
    obj=client().get_object(**ref(a))
    with obj["Body"] as body, path.open("wb") as out:
        shutil.copyfileobj(body,out)
    if path.stat().st_size!=a.size_bytes or digest(path)!=obj["Metadata"].get("sha256"):
        raise IOError("Cloud copy did not verify")

def promote(db,assets):
    if not bucket or not assets:
        return []
    paths=[]
    sent=[]
    try:
        if db.get_bind().dialect.name=="postgresql":
            db.execute(text("SELECT pg_advisory_xact_lock(718290311)"))
        if usage(True)+sum(a.size_bytes for a in assets)>limit:
            log.warning("Storage threshold reached. Keeping completed media locally.")
            return []
        for a in assets:
            p=local(a)
            if p.stat().st_size!=a.size_bytes:
                raise IOError("Size mismatch")
            sha=digest(p)
            with p.open("rb") as stream:
                client().put_object(**ref(a),Body=stream,ContentType=a.content_type,Metadata={"sha256":sha},
                                    CacheControl="private, no-store")
            sent.append(a)
            h=client().head_object(**ref(a))
            if h["ContentLength"]!=a.size_bytes or h["Metadata"].get("sha256")!=sha:
                raise IOError("Upload verification failed")
            paths.append(p)
        if gen_settings.cloud_worker:
            from .pdf_builder import inspect_pages, iter_pdf
            from .models import Story
            pages = sorted((a for a in assets if a.kind == "comic_page"),key=lambda a:a.page_index)
            if not pages:
                raise IOError("No comic pages")
            first = pages[0]
            story = db.get(Story,first.story_id)
            pdf = tempfile.TemporaryFile()
            with pdf:
                for chunk in iter_pdf(inspect_pages([local(a) for a in pages]),title=story.title):
                    pdf.write(chunk)
                size = pdf.tell()
                pdf.seek(0)
                sha = hashlib.file_digest(pdf,"sha256").hexdigest()
                pdf.seek(0)
                key = prefix+f"{first.user_id}/{first.story_id}/{first.job_id}/comic.pdf"
                client().put_object(Bucket=bucket,Key=key,Body=pdf,ContentType="application/pdf",
                                    Metadata={"sha256":sha},CacheControl="private, no-store")
                metadata = client().head_object(Bucket=bucket,Key=key)
                if metadata["ContentLength"]!=size or metadata["Metadata"].get("sha256")!=sha:
                    raise IOError("Comic verification failed")
        for a in assets:
            a.rel_path="r2/"+rel(a)
        return paths
    except Exception as exc:
        log.warning("Cloud transfer failed (%s), retaining local media",type(exc).__name__)
        for a in sent:
            try: client().delete_object(**ref(a))
            except Exception: log.error("Pending cloud cleanup for %s",a.id)
        return []
    finally:
        cache.clear()

def cleanup(paths):
    for path in paths:
        try: path.unlink(missing_ok=True)
        except OSError: log.warning("Staging cleanup pending")

@lru_cache(maxsize=512)
def _preview_link(bucket_name, key, window):
    # Reuse one signed URL within a five-minute window so Chrome can reuse the image.
    return client().generate_presigned_url(
        "get_object", Params={"Bucket": bucket_name, "Key": key}, ExpiresIn=600
    )


def cover_preview(asset):
    """Only call after checking the owner and latest completed job."""
    if not asset or not cloud(asset) or not bucket or asset.kind not in ("cover", "scene_image"):
        return None
    try:
        params = ref(asset)
        return _preview_link(params["Bucket"], params["Key"], int(time.time()) // 300)
    except Exception:
        log.warning("Preview signing unavailable. Using the authenticated media route.")
        return None


def redirect(a,filename=None):
    from fastapi.responses import RedirectResponse
    from urllib.parse import quote
    args=ref(a)
    if filename:
        args["ResponseContentDisposition"]="attachment; filename*=UTF-8''"+quote(filename,safe="")
    url=client().generate_presigned_url("get_object",Params=args,ExpiresIn=1800)
    return RedirectResponse(url,headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"})

def stage_pdf(pages,folder):
    paths=[]
    for a in pages:
        if cloud(a):
            p=Path(folder)/local(a).name
            fetch(a,p)
        else:
            p=local(a)
        if not p.is_file():
            raise api_error(404,"missing","Comic page unavailable.")
        paths.append(p)
    return paths


def transfer(job_id):
    from .database import SessionLocal
    from .models import Story
    from .generation_models import GenerationJob
    with SessionLocal() as db:
        sid=db.scalar(select(GenerationJob.story_id).where(GenerationJob.id==job_id))
        story = db.scalar(select(Story).where(Story.id==sid).with_for_update()) if sid else None
        if not story:
            return
        job=db.get(GenerationJob,job_id,with_for_update=True)
        if not job or job.status not in ("running","completed") or (job.result or {}).get("r2_state")!="pending":
            return
        publishing = job.status == "running"
        if publishing and (not gen_settings.cloud_worker or story.user_id != job.user_id or story.status != "generating"):
            return
        assets=db.scalars(select(StoryAsset).where(StoryAsset.job_id==job.id)).all()
        valid = assets and all(not cloud(a) and a.user_id==job.user_id and a.story_id==sid for a in assets)
        if publishing:
            valid = (valid and sum(a.kind=="video" for a in assets)==1
                     and sum(a.kind=="comic_page" for a in assets)==job.result["page_count"]
                     and sum(a.kind=="scene_image" for a in assets)==job.result["scene_image_count"]
                     and sum(a.kind=="intro_page" for a in assets)==job.result["intro_page_count"]
                     and any(a.kind=="cover" for a in assets)==job.result["has_cover"])
        staged=promote(db,assets) if valid else []
        attempts=(job.result or {}).get("r2_attempts",0)+1
        state="uploaded" if staged else ("fallback" if attempts>=3 else "pending")
        if publishing:
            from .models import utcnow
            job.last_heartbeat_at = utcnow()
            if staged:
                story.status = job.status = "completed"
                story.updated_at = job.finished_at = job.last_heartbeat_at
                job.message = None
            elif state == "fallback":
                from .generation_service import fail_job
                state = "upload_failed"
                fail_job(db,job,stage=job.current_stage,code="cloud_upload_failed",
                         message="We couldn't save the video and comic online. Please contact support to recover the files.",
                         retryable=False)
            else:
                job.message = "Retrying the upload of your video and comic..."
        job.result={**job.result,"r2_state":state,"r2_attempts":attempts}
        db.commit()
        cleanup(staged)
        log.info("Media job %s storage %s",job_id,state)

def resume(stop):
    from .database import SessionLocal
    from .generation_models import GenerationJob
    if not bucket:
        return
    while not stop.is_set():
        try:
            with SessionLocal() as db:
                statuses = ("completed","running") if gen_settings.cloud_worker else ("completed",)
                ids=db.scalars(select(GenerationJob.id).where(GenerationJob.status.in_(statuses),
                    GenerationJob.result["r2_state"].as_string()=="pending")).all()
            for jid in ids:
                if stop.is_set(): return
                transfer(jid)
        except Exception as exc:
            log.warning("Media resume deferred (%s)",type(exc).__name__)
        stop.wait(120)
