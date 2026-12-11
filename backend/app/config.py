
from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):

    # Application configuration
    APP_NAME: str = "MLM Franchisee Management API"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"

    # Supabase configuration
    SUPABASE_URL: str
    SUPABASE_PUBLISHABLE_KEY: str
    SUPABASE_SECRET_KEY: SecretStr

    # PostgreSQL configuration
    POSTGRES_HOST: str
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "postgres"
    POSTGRES_USER: str
    POSTGRES_PASSWORD: SecretStr

    # Password recovery configuration
    PASSWORD_RECOVERY_REDIRECT_URL: str
    PASSWORD_RECOVERY_FRONTEND_URL: str | None = None

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )


@lru_cache
def get_settings() -> Settings:

    return Settings()
