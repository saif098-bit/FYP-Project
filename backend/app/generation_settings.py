"""Settings for the story-generation bridge (FastAPI <-> n8n).

Kept in its own module so Phase 1/2 `config.py` is untouched. Reads the same backend/.env.
Every value has a safe default; nothing here is required until Phase 3B milestone 2 (dispatcher).
"""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent  # the backend/ folder, independent of the working directory


class GenerationSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # n8n -> FastAPI callbacks: secret used to sign one token per job attempt (>= 32 chars).
    n8n_callback_secret: str = ""
    # Base URL that n8n (inside Docker) uses to reach this API. Sent to n8n in every job request.
    n8n_callback_base_url: str = "http://host.docker.internal:8000"

    # FastAPI -> n8n (used by the dispatcher in milestone 2; defined here so the contract is complete).
    n8n_webhook_url: str = ""
    n8n_webhook_secret: str = ""

    # Dispatcher / queue policy (Phase 2)
    generation_max_concurrent: int = 1  # jobs running in n8n at once; keep 1 until video-service/piper are measured
    generation_max_per_day: int = 10  # new generation requests per user per rolling 24 h (protects free API quotas)
    dispatch_timeout_seconds: int = 15  # how long to wait for n8n to ACCEPT a job (n8n answers immediately)
    stale_dispatched_minutes: int = 10  # dispatched but n8n never reported progress
    stale_running_minutes: int = 45  # running but silent; must exceed the 30 min Render Video timeout
    sweeper_interval_seconds: int = 30

    # Where generated media is stored (relative paths resolve against the backend/ folder).
    media_dir: str = "media"
    cloud_worker: bool = False
    max_image_mb: int = 10
    max_video_mb: int = 300
    max_comic_pages: int = 40

    @property
    def media_root(self) -> Path:
        """Absolute media folder. A relative MEDIA_DIR is anchored to backend/, NOT to the shell's current folder,
        so stories stay findable no matter where uvicorn is started from."""
        p = Path(self.media_dir).expanduser()
        return (p if p.is_absolute() else BACKEND_DIR / p).resolve()

    @property
    def callbacks_configured(self) -> bool:
        return len(self.n8n_callback_secret) >= 32

    @property
    def dispatch_configured(self) -> bool:
        """True when the backend can start jobs in n8n AND n8n can call back."""
        return (
            self.callbacks_configured
            and self.n8n_webhook_url.startswith(("http://", "https://"))
            and len(self.n8n_webhook_secret) >= 16
        )


@lru_cache
def get_generation_settings() -> GenerationSettings:
    return GenerationSettings()


gen_settings = get_generation_settings()
