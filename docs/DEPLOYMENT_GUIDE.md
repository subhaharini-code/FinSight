# FinSight — Deployment Guide (Phase 9C)

This guide documents how to run, build, configure, secure, and deploy **FinSight – Corporate Financial Analysis & Credit Risk Intelligence Platform** using Docker Compose or cloud container platforms.

> **Important:** FinSight has **not** been deployed to any public cloud environment yet. No public URLs are claimed. All commands below preserve existing local PostgreSQL data (`finsight_pgdata`).

---

## 1. Architecture Overview

```text
Browser (HTTPS at Edge Proxy in prod)
   │
   ▼
[frontend]  nginxinc/nginx-unprivileged:1.27-alpine  (non-root, port 8080)
   ├── Serves static Vite/React bundle (/usr/share/nginx/html)
   ├── SPA history fallback (/ → /index.html)
   ├── Rate-limits /api/auth/ (30 req/min, burst 20)
   └── Proxies /api/* ──► http://backend:8000/api/*   (Docker internal DNS)
                             │
                             ▼
[backend]   python:3.12-slim + FastAPI + Uvicorn (non-root, 2 workers, port 8000)
   └── SQLAlchemy 2.0 + psycopg v3 ──► postgres:5432  (Docker internal DNS)
                                          │
                                          ▼
[postgres]  postgres:16-alpine  (named volume: finsight_pgdata, host port 5433)
```

### Default Port Allocation

| Service | Container Port | Host Port | Purpose |
|---|---:|---:|---|
| Native Windows PostgreSQL (if installed) | — | `5432` | Avoided intentionally |
| Docker PostgreSQL (`finsight-postgres`) | `5432` | `5433` | Persistent `finsight_pgdata` volume |
| Local Vite dev server (`npm run dev`) | — | `5173` | Local frontend dev with HMR |
| FastAPI backend (`finsight-backend`) | `8000` | `8000` | REST API + `/docs` + `/api/health` |
| Containerized frontend (`finsight-frontend`) | `8080` | `8080` | Unprivileged Nginx SPA + `/api/` proxy |

---

## 2. Prerequisites

- **Local development:** Node.js 22+, npm 10+, Python 3.11+ (tested on 3.14 locally and 3.12 in Docker), Docker Desktop (for PostgreSQL).
- **Full-stack Docker:** Docker Engine / Docker Desktop with Compose v2 (`docker compose`).

---

## 3. Environment Configuration

Never commit `.env`, `.env.local`, or `backend/.env` to Git. All three are ignored in `.gitignore`.

### Templates

| File | Used By | Contains Secrets? |
|---|---|---|
| `.env.example` | Root Docker Compose & frontend template | Placeholders only |
| `backend/.env.example` | Standalone local FastAPI dev (`backend/.env`) | Placeholders only |

### Key Variables

| Variable | Local Dev | Docker Compose | Production | Notes |
|---|---|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | `/` | `/` (proxied) or `https://api.example.com` | **Public.** Bundled into browser JS. Never put secrets here. |
| `ENVIRONMENT` | `development` | `production` | `production` | Enables fail-fast security checks in `backend/app/core/config.py`. |
| `DEBUG` | `true` | `false` | `false` | Must be `false` in production. |
| `POSTGRES_HOST` | `localhost` | `postgres` (Docker DNS) | Managed DB host | Inside containers, never use `localhost` for another container. |
| `POSTGRES_PORT` | `5433` | `5432` (internal) | `5432` | Host mapping stays `5433:5432` to avoid `5432` conflicts. |
| `POSTGRES_USER` | `finsight_user` | `finsight_user` | Strong unique user | Match existing DB owner. |
| `POSTGRES_PASSWORD` | Set in `backend/.env` | Set in root `.env` | Secret Manager | Never hardcode in Compose or Git. |
| `POSTGRES_DB` | `finsight_db` | `finsight_db` | Production DB name | Match existing database. |
| `JWT_SECRET_KEY` | Random hex | Random 64-char hex | Secret Manager | Production boot fails if default, placeholder, or `<32` chars. |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | `60` | `15`–`60` | Short-lived access tokens recommended. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | `http://localhost:8080,http://127.0.0.1:8080` | Exact HTTPS origins | Wildcard `*` is rejected in `ENVIRONMENT=production`. |

Generate a cryptographically strong `JWT_SECRET_KEY`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

---

## 4. Local Development Workflow

1. **Start PostgreSQL only (preserves `finsight_pgdata`):**
   ```bash
   docker compose up -d postgres
   ```
2. **Backend (uses `backend/.env`):**
   ```bash
   cd backend
   .venv\Scripts\activate      # Windows PowerShell: .venv\Scripts\Activate.ps1
   alembic upgrade head
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
3. **Frontend (uses `.env.local` or defaults to `http://127.0.0.1:8000`):**
   ```bash
   npm install
   npm run dev
   ```
   Demo mode works completely offline in `localStorage` without starting the backend or PostgreSQL.

---

## 5. Full-Stack Docker Compose Workflow

1. **Create root `.env` from `.env.example`:**
   Fill in `POSTGRES_PASSWORD` (matching the existing volume password if reusing `finsight_pgdata`) and a unique 64-character `JWT_SECRET_KEY`.
2. **Build images:**
   ```bash
   docker compose --env-file .env build
   ```
3. **Start PostgreSQL and run migrations explicitly:**
   ```bash
   docker compose --env-file .env up -d postgres
   docker compose --env-file .env --profile tools run --rm migrate
   ```
   Running migrations via the opt-in `migrate` service prevents multiple API workers/replicas from racing on schema upgrades at container startup and never drops or resets data.
4. **Start backend and frontend:**
   ```bash
   docker compose --env-file .env up -d backend frontend
   ```
5. **Verify health:**
   - Nginx health: `http://localhost:8080/nginx-health` (expects `ok`)
   - API health (proxied): `http://localhost:8080/api/health` (expects `status: "ok"`, `database_connected: true`)
   - Frontend SPA: `http://localhost:8080/`
6. **Stop containers safely (keeps `finsight_pgdata` intact):**
   ```bash
   docker compose down
   ```
   > **Never run `docker compose down -v`** unless you intend to permanently erase all PostgreSQL data.

---

## 6. Database & Alembic Migration Strategy

- **Current head revision:** `0002_add_financial_year_dates` (9 tables: `alembic_version`, `users`, `companies`, `financial_years`, `income_statements`, `balance_sheets`, `cash_flow_statements`, `saved_scenarios`, `report_metadata`).
- **No `create_all()` in startup code:** Schema changes are strictly managed through Alembic migrations.
- **Upgrade:** `alembic upgrade head` (or `docker compose --profile tools run --rm migrate`).
- **Downgrade precaution:** Downgrading `0002_add_financial_year_dates` drops `start_date` and `end_date`; downgrading `0001_initial_schema` drops all tables. Always take a `pg_dump` backup before any production downgrade.
- **Backup & restore:**
  ```bash
  # Backup
  docker exec finsight-postgres pg_dump -U finsight_user -d finsight_db -Fc -f /tmp/finsight.dump
  docker cp finsight-postgres:/tmp/finsight.dump ./finsight.dump

  # Restore into an empty target database
  docker cp ./finsight.dump finsight-postgres:/tmp/finsight.dump
  docker exec finsight-postgres pg_restore -U finsight_user -d finsight_db --clean --if-exists /tmp/finsight.dump
  ```

---

## 7. Production Security Checklist

### Configured in Repository (Active When Built/Run)

- [x] Non-root containers (`finsight` UID `10001` in backend; `nginx-unprivileged` UID `101` in frontend).
- [x] Backend production fail-fast validator (`ENVIRONMENT=production` rejects `DEBUG=true`, default/short/placeholder `JWT_SECRET_KEY`, and wildcard `*` CORS origins).
- [x] JWT claims locked (`sub`, `exp`, `iat`, `type="access"`), required claims enforced on decode.
- [x] Nginx baseline headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, conservative `Content-Security-Policy` (`frame-ancestors 'none'`).
- [x] Nginx `server_tokens off;`, `client_max_body_size 2m;`, and basic auth rate limiting (`/api/auth/` → `30r/m`, burst `20`).
- [x] Backend `.dockerignore` and root `.dockerignore` keep `.env`, tests, and backend code out of the frontend build context.

### Required at Cloud Edge / Future Phase (Not Configured in Local Docker)

- [ ] **HTTPS / TLS termination** (Let's Encrypt, Cloudflare, ALB, or Caddy) in front of Nginx.
- [ ] **HSTS header** (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) on the TLS-terminating proxy only (never on plain HTTP localhost).
- [ ] **CSP tuning** if hosting the API on a separate subdomain (update `connect-src 'self' https://api.your-domain.example`).
- [ ] **Distributed / WAF rate limiting** for auth and API endpoints beyond single-node Nginx memory zones.
- [ ] **Database network isolation:** Do not expose port `5433`/`5432` to the public internet in cloud deployments; use private VPC networking + TLS (`sslmode=require`).
- [ ] **Secret management:** Store `JWT_SECRET_KEY` and DB credentials in AWS Secrets Manager, GCP Secret Manager, Vault, or platform encrypted env vars.
- [ ] **Auth token hardening roadmap:** `src/services/tokenStorage.js` currently stores the JWT in `localStorage` (dev-friendly, XSS-accessible). For high-security production deployments, migrate to `HttpOnly; Secure; SameSite=Lax/Strict` cookies paired with CSRF protection.
- [ ] **Disable `/docs` and `/redoc` or restrict access** if your production security policy forbids public OpenAPI discovery.

---

## 8. Cloud Deployment Options (Reference Only)

Choose any container-friendly platform — do **not** hardcode secrets into images:

1. **Managed PostgreSQL:** Provision PostgreSQL 16 (RDS, Cloud SQL, Supabase, Neon, Railway Postgres) with automated daily backups and private networking/TLS.
2. **Backend (`backend/Dockerfile`):** Deploy as a container service running `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 2 --proxy-headers`. Execute `alembic upgrade head` as a pre-deploy/release job.
3. **Frontend (`Dockerfile`):**
   - *Unified origin:* Keep Nginx proxying `/api/*` by configuring the proxy target or deploying behind one edge gateway.
   - *Split hosting (e.g., Vercel / Netlify / Cloudflare Pages):* Build with `npm run build` and `VITE_API_BASE_URL=https://api.your-domain.example`, and set matching `CORS_ORIGINS` on FastAPI.

---

## 9. Frontend Performance Notes

- Route-level `React.lazy()` + `<Suspense>` code splitting for all 9 secondary pages in `src/App.jsx`.
- Dynamic `import('../utils/reports/pdfGenerator.js')` in `src/pages/ReportsPage.jsx` keeps `jspdf`, `jspdf-autotable`, `html2canvas`, and `dompurify` out of the initial page load (while preserving synchronous Node.js imports for tests).
- Explicit `manualChunks` in `vite.config.js` separates React, Framer Motion, Recharts, Lucide icons, and PDF libraries for optimal browser caching.
- Nginx serves Vite content-hashed `/assets/*` with `Cache-Control: public, immutable` (`1y`), `/index.html` with `no-cache`, and gzip enabled.

---

## 10. Troubleshooting

| Issue | Likely Cause | Fix |
|---|---|---|
| `port is already allocated` on `5432` | Native local PostgreSQL occupies `5432` | Keep `POSTGRES_PORT=5433` on host |
| Backend exits on startup in Docker | `ENVIRONMENT=production` with missing/short `JWT_SECRET_KEY` or `DEBUG=true` | Set `DEBUG=false` and a >=32-char random `JWT_SECRET_KEY` in `.env` |
| `dockerDesktopLinuxEngine` pipe error | Docker Desktop not running | Start Docker Desktop and wait for healthy engine |
| `CORS` error in browser | Browser origin missing from `CORS_ORIGINS` | Use same-origin `VITE_API_BASE_URL=/` via Nginx or add exact origin |
| `502 Bad Gateway` on `/api/*` | Backend container unhealthy or still starting | Check `docker compose ps` and `docker compose logs backend` |
| Frontend still shows old build after deploy | Browser cached `index.html` | Confirm Nginx serves `index.html` with `Cache-Control: no-cache` |

---

## 11. Monitoring & Logging Recommendations

- Poll `GET /api/health` for uptime checks (monitors both API process and live DB query).
- Ship container stdout/stderr JSON logs to CloudWatch, Datadog, Grafana Loki, or platform log drains (FinSight never logs passwords, JWTs, or database credentials).
- Monitor HTTP `4xx`/`5xx` rates, auth `401`/`429` spikes, p95 latency, PostgreSQL connection pool usage, disk space, and daily backup verification status.
