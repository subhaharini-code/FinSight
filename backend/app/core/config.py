"""Environment-driven application configuration using Pydantic Settings.

Never hardcodes database passwords or production JWT secrets.
"""

from functools import lru_cache
from typing import List, Optional
from urllib.parse import quote_plus

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_DEFAULT_JWT_SECRET = "dev-only-change-me-in-env-use-64-char-random-hex"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="FinSight API")
    app_version: str = Field(default="0.1.0-phase8a")
    environment: str = Field(default="development")
    debug: bool = Field(default=True)

    # PostgreSQL configuration read strictly from environment variables
    postgres_host: str = Field(default="localhost")
    postgres_port: int = Field(default=5432, ge=1, le=65535)
    postgres_user: str = Field(default="")
    postgres_password: str = Field(default="")
    postgres_db: str = Field(default="finsight_db")

    # Optional full SQLAlchemy URL override
    database_url: Optional[str] = Field(default=None)

    # Connection pool settings (used for PostgreSQL)
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_max_overflow: int = Field(default=10, ge=0, le=100)
    db_pool_timeout: int = Field(default=30, ge=1, le=120)
    db_pool_recycle: int = Field(default=1800, ge=60)

    # Security / JWT (must be provided via .env in production)
    jwt_secret_key: str = Field(default=_DEV_DEFAULT_JWT_SECRET)
    jwt_algorithm: str = Field(default="HS256")
    jwt_access_token_expire_minutes: int = Field(default=60, ge=5, le=10080)

    # CORS origins for existing Vite React frontend
    cors_origins: str = Field(default="http://localhost:5173,http://127.0.0.1:5173")

    @field_validator("database_url", mode="before")
    @classmethod
    def _empty_str_to_none(cls, v: Optional[str]) -> Optional[str]:
        if isinstance(v, str) and not v.strip():
            return None
        return v

    @model_validator(mode="after")
    def _enforce_production_security(self) -> "Settings":
        """Fail fast at startup if insecure defaults are active in production."""
        if self.environment.strip().lower() == "production":
            if self.debug:
                raise ValueError("DEBUG must be False when ENVIRONMENT=production.")
            secret = (self.jwt_secret_key or "").strip()
            if (
                not secret
                or secret == _DEV_DEFAULT_JWT_SECRET
                or "replace_with" in secret.lower()
                or len(secret) < 32
            ):
                raise ValueError(
                    "JWT_SECRET_KEY must be a unique secret of at least 32 characters in production."
                )
            if "*" in self.cors_origin_list:
                raise ValueError("Wildcard CORS origins ('*') are forbidden when ENVIRONMENT=production.")
        return self

    @property
    def cors_origin_list(self) -> List[str]:
        """Parse comma-separated CORS origins cleanly."""
        raw = self.cors_origins.strip()
        if raw.startswith("["):
            import json
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(o).strip() for o in parsed if str(o).strip()]
            except ValueError:
                pass
        return [origin.strip() for origin in raw.split(",") if origin.strip()]

    @property
    def resolved_database_url(self) -> str:
        """Build PostgreSQL psycopg v3 SQLAlchemy URL if DATABASE_URL isn't explicitly set."""
        if self.database_url:
            return self.database_url
        user = quote_plus(self.postgres_user) if self.postgres_user else ""
        pwd = quote_plus(self.postgres_password) if self.postgres_password else ""
        credentials = f"{user}:{pwd}@" if user or pwd else ""
        return (
            f"postgresql+psycopg://{credentials}"
            f"{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )


@lru_cache
def get_settings() -> Settings:
    """Cached settings singleton."""
    return Settings()
