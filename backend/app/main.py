import logging
import threading
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text

from .admin_models import migrate_admin_schema
from .config import settings
from .database import Base, engine
from . import generation_models  # noqa: F401  (registers the generation tables for create_all)
from .generation_service import run_sweeper
from .generation_settings import gen_settings
from .routers import admin, auth, generation, ideas, learning, library, n8n_callbacks, stories

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("storyspark")


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.cloud_library:
        yield
        return
    for attempt in range(1, 11):  # wait for PostgreSQL container to accept connections
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            break
        except Exception as exc:  # noqa: BLE001
            log.warning("Database not ready (attempt %s/10): %s", attempt, type(exc).__name__)
            time.sleep(2)
    else:
        raise RuntimeError("Could not connect to PostgreSQL. Is the Docker container running?")
    Base.metadata.create_all(bind=engine)
    with engine.begin() as connection:
        if "language" not in {column["name"] for column in inspect(connection).get_columns("stories")}:
            column = "IF NOT EXISTS language" if connection.dialect.name == "postgresql" else "language"
            connection.execute(text(f"ALTER TABLE stories ADD COLUMN {column} VARCHAR(2) NOT NULL DEFAULT 'en'"))
    migrate_admin_schema(engine)
    admin.dispatch_pending_account_notifications()
    if not settings.smtp_configured:
        log.warning("SMTP is not configured: registration and password reset will return 503 until it is.")
    if not gen_settings.dispatch_configured:
        log.warning("Story generation is disabled: set N8N_CALLBACK_SECRET (32+), N8N_WEBHOOK_URL and N8N_WEBHOOK_SECRET (16+) in backend/.env.")
    stop = threading.Event()
    sweeper = threading.Thread(target=run_sweeper, args=(stop,), name="storyspark-sweeper", daemon=True)
    sweeper.start()
    from .cloud_media import resume
    threading.Thread(target=resume,args=(stop,),name="storage-resume",daemon=True).start()
    yield
    stop.set()


app = FastAPI(title="Learn Through Innovation AI API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "X-Requested-With"],
)


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    fields: dict[str, str] = {}
    for err in exc.errors():
        field = str(err["loc"][1]) if len(err["loc"]) > 1 else "body"
        msg = str(err.get("msg", "Invalid value")).removeprefix("Value error, ")
        if field == "body":  # model-level validators
            field = "confirm_password" if "match" in msg else "form"
        fields.setdefault(field, msg)
    return JSONResponse(
        status_code=422,
        content={"detail": {"code": "validation_error", "message": "Please check the highlighted fields.", "fields": fields}},
    )


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api")
app.include_router(stories.router, prefix="/api")
app.include_router(generation.router, prefix="/api")
app.include_router(library.router, prefix="/api")
app.include_router(library.history_router, prefix="/api")
if not settings.cloud_library:
    app.include_router(n8n_callbacks.router, prefix="/api")

app.include_router(learning.router, prefix="/api")

app.include_router(ideas.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
