"""Health check endpoint."""

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings
from app.database.connection import engine
from app.schemas.common import HealthResponse
from app.services.db_health import check_database_connection

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Check API and database health")
def health_check() -> HealthResponse:
    settings = get_settings()
    connected, dialect, detail = check_database_connection(engine)
    return HealthResponse(
        status="ok" if connected else "degraded",
        app_name=settings.app_name,
        version=settings.app_version,
        database_dialect=dialect,
        database_connected=connected,
        database_detail=None if connected else detail,
        timestamp=datetime.now(timezone.utc),
    )
