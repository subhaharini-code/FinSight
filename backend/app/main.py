"""FinSight FastAPI Application Entrypoint (Phase 8A Foundation)."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routers.health import router as health_router
from app.schemas.common import RootResponse


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "FinSight Corporate Financial Analysis & Credit Risk Intelligence API. "
            "Phase 8A provides the PostgreSQL, SQLAlchemy 2.0, Alembic, and security foundation."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # CORS configured for existing Vite React frontend (never wildcard with credentials)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router)

    @application.get("/", response_model=RootResponse, tags=["Meta"])
    def read_root() -> RootResponse:
        return RootResponse(
            name=settings.app_name,
            version=settings.app_version,
            environment=settings.environment,
            docs_url="/docs",
            health_url="/api/health",
            message="FinSight Phase 8A backend is running.",
        )

    return application


app = create_app()
