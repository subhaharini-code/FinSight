"""FinSight FastAPI Application Entrypoint (Phase 8A Foundation)."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routers.auth import router as auth_router
from app.routers.companies import router as companies_router
from app.routers.financial_years import router as financial_years_router
from app.routers.health import router as health_router
from app.routers.statements import router as statements_router
from app.schemas.common import RootResponse


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "FinSight Corporate Financial Analysis & Credit Risk Intelligence API. "
            "Includes PostgreSQL foundation (Phase 8A), JWT Authentication (Phase 8B.1), "
            "user-isolated Company Management APIs (Phase 8B.2), Financial Year Management "
            "APIs (Phase 8B.3), and Three Financial Statement APIs (Phase 8B.4)."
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
    application.include_router(auth_router)
    application.include_router(companies_router)
    application.include_router(financial_years_router)
    application.include_router(statements_router)

    @application.get("/", response_model=RootResponse, tags=["Meta"])
    def read_root() -> RootResponse:
        return RootResponse(
            name=settings.app_name,
            version=settings.app_version,
            environment=settings.environment,
            docs_url="/docs",
            health_url="/api/health",
            message="FinSight Phase 8B backend is running.",
        )

    return application


app = create_app()
