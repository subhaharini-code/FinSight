# FinSight FastAPI Backend — Production-Ready Dockerfile (Phase 9C)
# Uses Python 3.12 slim, non-root user, no --reload, healthcheck, explicit migrations.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Create dedicated non-root runtime user
RUN groupadd --system --gid 10001 finsight \
    && useradd --system --uid 10001 --gid finsight --home-dir /app --shell /sbin/nologin finsight

WORKDIR /app

# Install Python dependencies first for optimal Docker layer caching
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend application and Alembic migration files (never .env or tests)
COPY --chown=finsight:finsight app ./app
COPY --chown=finsight:finsight alembic ./alembic
COPY --chown=finsight:finsight alembic.ini ./alembic.ini

USER finsight

EXPOSE 8000

# Verify both HTTP responsiveness and live database connectivity
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import json, urllib.request; r = urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4); data = json.loads(r.read().decode()); assert r.status == 200 and data.get('database_connected') is True"

# Production ASGI server (no --reload). Run Alembic migrations explicitly via:
#   docker compose --profile tools run --rm migrate
# For high-concurrency production, override --workers via command or orchestrator.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2", "--proxy-headers"]
