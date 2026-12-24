from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    groq_api_key: str = ""
    story_ideas_model: str = "openai/gpt-oss-20b"
    database_url: str
    secret_key: str
    frontend_origin: str = "http://localhost:5173"

    cookie_name: str = "storyspark_session"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"  # lax | strict | none
    access_token_hours: int = 12
    remember_days: int = 30

    otp_ttl_minutes: int = 10
    otp_max_attempts: int = 5
    otp_resend_cooldown_seconds: int = 60
    otp_max_sends_per_hour: int = 5

    cloud_library: bool = False
    gmail_client_id: str = ""
    gmail_client_secret: str = ""
    gmail_refresh_token: str = ""

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_from_name: str = "Lernova AI"

    @field_validator("secret_key")
    @classmethod
    def _secret_long_enough(cls, v: str) -> str:
        if len(v) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long")
        return v

    @property
    def smtp_configured(self) -> bool:
        if self.cloud_library:
            return bool(self.gmail_client_id and self.gmail_client_secret
                        and self.gmail_refresh_token and self.smtp_from_email)
        return bool(self.smtp_host and self.smtp_username and self.smtp_password and self.smtp_from_email)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
