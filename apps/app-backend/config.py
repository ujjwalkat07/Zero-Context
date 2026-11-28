"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    """Runtime settings for the Zero-Context API."""

    app_name: str = "Zero-Context API"
    version: str = "0.2.0"
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/zero_context",
    )
    auth_secret: str = os.getenv("AUTH_SECRET", "dev-insecure-secret-change-in-prod")
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    token_ttl_seconds: int = 60 * 60 * 24 * 7  # 7 days
    cors_origins: tuple[str, ...] = ("*",)


settings = Settings()
