"""Run the existing generation dispatcher alongside n8n in Docker."""
from contextlib import asynccontextmanager
import logging
import os
import threading
import time
from datetime import timedelta

from fastapi import FastAPI
from sqlalchemy import create_engine, select, text
from . import generation_models
from .cloud_media import resume
from .database import SessionLocal, engine
from .generation_service import dispatch_pending, sweep_stale
from .generation_settings import gen_settings
from .models import utcnow
from .routers.n8n_callbacks import router
from .routers.admin import n8n_health
from .worker_bridge import heartbeat, queue_version

log = logging.getLogger("lernova.worker")
logging.basicConfig(level=logging.INFO)
local = create_engine(os.environ["LOCAL_DATABASE_URL"], pool_pre_ping=True, hide_parameters=True)


def local_busy():
    with local.connect() as connection:
        return connection.execute(text("""
            SELECT EXISTS(SELECT 1 FROM generation_jobs
                          WHERE status IN ('queued','dispatched','running'))
        """)).scalar_one()


def recovery_until(now, previous, deadline):
    # A sleeping laptop advances wall time while Docker and n8n are paused.
    # Let callbacks resume before declaring previously active work abandoned.
    if previous is None or now - previous > timedelta(minutes=2):
        return now + timedelta(minutes=15)
    return deadline


def run(stop):
    previous = object()
    last_poll = 0
    outstanding = False
    last_online = deadline = None
    while not stop.is_set():
        try:
            healthy = n8n_health() == "ready"
            if healthy:
                heartbeat()
            version = queue_version()
            now = utcnow()
            deadline = recovery_until(now, last_online, deadline)
            last_online = now
            if outstanding or version != previous or time.monotonic() - last_poll > 600:
                if now >= deadline:
                    sweep_stale()
                if healthy and not local_busy():
                    dispatch_pending()
                with SessionLocal() as db:
                    outstanding = db.scalar(select(generation_models.GenerationJob.id).where(
                        generation_models.GenerationJob.status.in_(("queued","dispatched","running"))).limit(1)) is not None
                previous = version
                last_poll = time.monotonic()
        except Exception as exc:
            log.warning("Worker cycle failed (%s)",type(exc).__name__)
        stop.wait(12)


@asynccontextmanager
async def lifespan(app):
    if not gen_settings.dispatch_configured:
        raise RuntimeError("Worker callback or n8n credentials are missing")
    if "neon.tech" not in (engine.url.host or ""):
        raise RuntimeError("Worker needs a Neon database")
    stop = threading.Event()
    for handler in (run,resume):
        threading.Thread(target=handler,args=(stop,),daemon=True).start()
    yield
    stop.set()


app=FastAPI(lifespan=lifespan,docs_url=None,redoc_url=None,openapi_url=None)
app.include_router(router,prefix="/api")


@app.get("/health")
def health():
    return {"status":"ok"}
