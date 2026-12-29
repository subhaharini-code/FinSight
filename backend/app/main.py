"""FinSight FastAPI Application Entrypoint (Phase 8A Foundation)."""

import math

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.routers.auth import router as auth_router
from app.routers.companies import router as companies_router
from app.routers.financial_years import router as financial_years_router
from app.routers.health import router as health_router
from app.routers.saved_scenarios import router as saved_scenarios_router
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
            "APIs (Phase 8B.3), Three Financial Statement APIs (Phase 8B.4), and Saved "
            "Scenario APIs (Phase 8B.5)."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # CORS configured for existing Vite React frontend (never wildcard with credentials)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept"],
    )

    application.include_router(health_router)
    application.include_router(auth_router)
    application.include_router(companies_router)
    application.include_router(financial_years_router)
    application.include_router(statements_router)
    application.include_router(saved_scenarios_router)

    def _sanitize_json_value(value):
        if isinstance(value, float) and not math.isfinite(value):
            return str(value)
        if isinstance(value, dict):
            return {k: _sanitize_json_value(v) for k, v in value.items()}
        if isinstance(value, list):
            return [_sanitize_json_value(v) for v in value]
        return value

    @application.exception_handler(RequestValidationError)
    async def safe_validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        # Ensure non-standard raw JSON tokens (NaN / Infinity / -Infinity) return
        # clean 422 JSON instead of crashing JSONResponse serialization with 500.
        return JSONResponse(
            status_code=422,
            content={"detail": jsonable_encoder(_sanitize_json_value(exc.errors()))},
        )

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
