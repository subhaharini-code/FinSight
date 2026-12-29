"""Shared Pydantic v2 schemas for API status and health endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class RootResponse(BaseModel):
    name: str
    version: str
    environment: str
    docs_url: str
    health_url: str
    message: str


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    database_dialect: str
    database_connected: bool
    database_detail: Optional[str] = None
    timestamp: datetime
