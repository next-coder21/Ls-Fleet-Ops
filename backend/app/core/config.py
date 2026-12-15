from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings read from the backend-local environment file."""

    app_name: str = "LsFleetOps"
    database_url: str
    valkey_url: str
    auth_local_demo: bool = False
    auth_origin: str | None = None
    auth_idle_minutes: int = Field(default=30, gt=0)
    auth_max_minutes: int = Field(default=720, gt=0)
    operations_cursor_secret: SecretStr | None = None

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
