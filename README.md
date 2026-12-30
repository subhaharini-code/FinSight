# FinSight – Corporate Financial Analysis & Credit Risk Intelligence Platform

A full-stack financial analytics and corporate credit risk intelligence web application built with **React, Vite, Tailwind CSS, Recharts, Framer Motion, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 16, and Docker**.

![Theme](https://img.shields.io/badge/Theme-Warm%20Ivory%20%26%20Copper%20Light-C2632F?style=flat-square)
![React](https://img.shields.io/badge/React-18-2B1B12?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-6-B85D2E?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-883C19?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4B3224?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Compose-6B442D?style=flat-square)

> **Repository:** <https://github.com/subhaharini-code/FinSight>  
> **Educational & Demo Data Notice:** Demo-mode companies and figures are synthetic illustrative data. The `0–100` credit risk score is a transparent, deterministic **educational analytical model** — it is **not** a bank credit rating, actual probability of default, or lending approval decision. No public cloud deployment URL exists yet.

---

## 1. Project Overview

FinSight transforms raw corporate financial statements into structured three-statement models, financial ratio diagnostics, transparent rule-based credit risk scores, peer benchmarks, double-entry scenario simulations, and formatted multi-page A4 PDF reports inside a warm ivory, cream, beige, copper, and espresso light-theme interface.

It supports **two strictly isolated persistence modes**:
- **Offline Demo Mode (`localStorage`)** — works immediately with pre-seeded synthetic companies and zero backend dependency.
- **Authenticated Full-Stack Mode (`FastAPI + PostgreSQL 16`)** — JWT authentication, strict per-user multi-tenant ownership isolation, exact `Numeric(18, 4)` storage, and explicit review-before-import migration modals for legacy local records.

---

## 2. Problem Statement & Objectives

**Problem:** Corporate financial review is often fragmented across disconnected spreadsheets, making it easy to miss unbalanced statements, coerce missing values into zero, lose track of multi-year comparisons, or rely on opaque risk ratings.

**Objectives:**
1. Unify company management, three financial statements, 17 ratios, risk scoring, peer benchmarking, scenario stress testing, and PDF reporting in one responsive platform.
2. Enforce strict accounting discipline (`null` vs `0`, zero-denominator safety, no silent balance-sheet plugs, immutable scenario copies).
3. Deliver production-style backend engineering: RESTful FastAPI services, JWT auth, SQLAlchemy 2.0 ORM, Alembic migrations, exact decimal handling, automated test suites, and non-root Docker packaging.

---

## 3. Key Features

- **Executive Overview Dashboard:** Dynamic company selector, animated KPI cards, interactive Revenue & Net Profit trend chart (`Recharts`), financial health panel, and filterable recent activity feed.
- **Company & Financial Year Management:** Full CRUD, search & industry filtering, company profile pages, duplicate-FY prevention, date-range validation (`start_date < end_date`), and CSV import with row-level preview/validation (demo mode).
- **Three Financial Statements:** Income Statement, Balance Sheet (`Assets = Liabilities + Equity` check without auto-plugging), and Indirect Cash Flow Statement reconciliation across multiple years side by side.
- **17 Financial Ratios:** Liquidity (3), Profitability (6), Leverage (3), Efficiency (3), and Cash Flow (2) with formulas, YoY deltas, average vs closing balance notes, and automatic suppression of industrial thresholds for Banks/NBFCs.
- **Educational Credit Risk Scoring (`0–100`):** Deterministic weighted scoring across 5 dimensions with animated gauge, explainability drivers, alerts, historical trend charts, and `Insufficient Data` handling when coverage `< 60%`.
- **Company Benchmarking:** Side-by-side comparison of `2–4` companies across headline metrics, 17 ratios, and risk classifications with bar and radar charts.
- **Scenario Simulator:** Interactive stress testing using `8` percentage-shift drivers across Base, Optimistic, Pessimistic, and Custom saved scenarios with double-entry balance-sheet reconciliation and zero mutation of baseline records.
- **5 Multi-Page A4 PDF Reports:** Executive Summary, Three Financial Statements, Ratio Analysis, Credit Risk Assessment, and Scenario Comparison generated client-side via `jsPDF` + `jsPDF-AutoTable` (dynamically imported on demand).
- **Authentication & Multi-User Isolation:** User registration (strong password policy + `bcrypt`), login (`HS256` JWT), session restoration (`/api/auth/me`), and strict user-scoped database queries.
- **Code Splitting & Containerization:** Route-level `React.lazy()` + `<Suspense>`, vendor chunk splitting (`293.91 kB` entry chunk, zero `>500 kB` warnings), non-root `backend/Dockerfile`, and unprivileged Nginx reverse proxy (`Dockerfile` + `nginx.conf`).

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3, Recharts, Framer Motion 11, Lucide React, `jsPDF` + `jsPDF-AutoTable` |
| Backend | Python 3.11+ (`3.12` in Docker, `3.14` local venv), FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Alembic |
| Auth & Security | `PyJWT` (`HS256`, locked `sub`/`exp`/`iat`/`type`), `bcrypt`, production config fail-fast guard |
| Database | PostgreSQL 16 (`psycopg` v3), 9 normalized tables, nullable `Numeric(18, 4)` monetary columns |
| Packaging & Ops | Docker Compose, multi-stage unprivileged Nginx `1.27-alpine`, non-root `python:3.12-slim` |

---

## 5. Architecture & Database Design

- **System Architecture Diagram:** [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)
- **PostgreSQL ER Diagram (9 tables):** [`docs/architecture/database-erd.md`](docs/architecture/database-erd.md)
- **Application & Auth Workflow:** [`docs/architecture/application-workflow.md`](docs/architecture/application-workflow.md)

Database tables managed via Alembic (`0001_initial_schema` → `0002_add_financial_year_dates`):
`users`, `companies`, `financial_years`, `income_statements`, `balance_sheets`, `cash_flow_statements`, `saved_scenarios`, `report_metadata` *(schema-provisioned for future report history)*, and `alembic_version`.

---

## 6. Financial Calculations, Credit Risk & Scenario Simulation

Full formulas, thresholds, weights, anchors, missing-data rules, and reconciliation equations are documented in [`docs/FINANCIAL_ENGINE.md`](docs/FINANCIAL_ENGINE.md).

- **Credit Risk Weights (higher score = higher risk):** Leverage `25%`, Liquidity `20%`, Profitability `20%`, Cash Flow `20%`, Debt Servicing `15%`.
- **Risk Bands:** `0–20` Low Risk · `21–40` Moderate Risk · `41–60` Elevated Risk · `61–80` High Risk · `81–100` Critical Risk.
- **Scenario Drivers (8 exact keys):** `revenueGrowthPct`, `cogsShiftPct`, `opexShiftPct`, `financeCostShiftPct`, `debtChangePct`, `currentAssetsChangePct`, `currentLiabilitiesChangePct`, `capexChangePct` (`-100` to `+500`).

---

## 7. API Overview

Complete request/response schemas and error codes are in [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md):

- **Health & Meta:** `GET /`, `GET /api/health`
- **Authentication:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Companies (JWT):** `POST`, `GET` (`?industry=`, `?search=`), `GET /{id}`, `PUT /{id}`, `DELETE /{id}` under `/api/companies`
- **Financial Years (JWT):** CRUD under `/api/companies/{company_id}/financial-years`
- **Three Statements (JWT):** `PUT`, `GET`, `DELETE` for `income-statement`, `balance-sheet`, and `cash-flow-statement` under `/api/companies/{company_id}/financial-years/{financial_year_id}`
- **Saved Scenarios (JWT):** CRUD + pagination/filter under `/api/companies/{company_id}/scenarios`

Interactive OpenAPI docs run at `http://127.0.0.1:8000/docs` and `/redoc`.

---

## 8. Authentication & Security

- Passwords hashed with `bcrypt` (never stored or returned in plaintext).
- `HS256` JWTs enforce `sub`, `exp`, `iat`, and `type="access"` claims on decode.
- Cross-user resource lookups return `404 Not Found` to prevent enumeration.
- Request schemas use `extra="forbid"` to block client-supplied ownership fields (`owner_user_id`, `company_id`).
- `ENVIRONMENT=production` fails fast if `DEBUG=true`, `JWT_SECRET_KEY` is default/placeholder/`< 32` chars, or `CORS_ORIGINS` contains `*`.
- Nginx (`nginx.conf`) adds `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, conservative CSP, `server_tokens off`, `client_max_body_size 2m`, and `/api/auth/` rate limiting (`30r/m`, burst `20`).
- External company websites sanitized to `http:` / `https:` with `rel="noopener noreferrer"`.

---

## 9. Installation & Setup

### Prerequisites
- Node.js `22+` and npm `10+`
- Python `3.11+`
- Docker Desktop (for PostgreSQL 16 and full-stack container runs)

### Environment Configuration
- **Root [`.env.example`](.env.example):** Docker Compose ports/vars and public `VITE_API_BASE_URL` (never place secrets in `VITE_*` variables).
- **Backend [`backend/.env.example`](backend/.env.example):** Standalone FastAPI settings (`POSTGRES_PORT=5433` on Windows avoids native PostgreSQL on `5432`).
- Generate a strong secret:
  ```bash
  python -c "import secrets; print(secrets.token_hex(32))"
  ```
- Real `.env`, `.env.local`, and `backend/.env` files are git-ignored.

### Local Development

```bash
# 1. Start PostgreSQL 16 container (preserves finsight_pgdata volume)
docker compose up -d postgres

# 2. Configure & run FastAPI backend
cp backend/.env.example backend/.env   # Fill POSTGRES_PASSWORD & JWT_SECRET_KEY
backend\.venv\Scripts\python.exe -m alembic upgrade head
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 3. Install & start Vite frontend
npm install
npm run dev
```

Visit `http://localhost:5173`. Demo mode works without starting the backend or database.

### Full-Stack Docker Compose

```bash
cp .env.example .env   # Fill POSTGRES_PASSWORD & 64-char JWT_SECRET_KEY
docker compose --env-file .env build
docker compose --env-file .env up -d postgres
docker compose --env-file .env --profile tools run --rm migrate
docker compose --env-file .env up -d backend frontend
```

Visit `http://localhost:8080` (Nginx proxies `/api/*` to `http://backend:8000`). See [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) for backups, cloud options, TLS/HSTS, and troubleshooting.

---

## 10. Database Migrations

```bash
# From backend/ (using venv)
alembic current
alembic upgrade head

# Via Docker Compose (explicit, non-destructive)
docker compose --env-file .env --profile tools run --rm migrate
```

Never run `docker compose down -v` unless you intend to erase all PostgreSQL data in `finsight_pgdata`.

---

## 11. Running Tests & Builds

```bash
# Frontend production build
npm run build

# Frontend regression suites (repo root)
node phase5_tests.mjs && node phase6_tests.mjs && node phase7_tests.mjs
node phase8c1_tests.mjs && node phase8c2_tests.mjs && node phase8c3_tests.mjs
node phase8c4_tests.mjs && node phase8c5_tests.mjs && node phase8c6_tests.mjs
node phase9b_tests.mjs

# Backend pytest suite (set TEST_POSTGRES_URL to include live PostgreSQL migration test)
backend\.venv\Scripts\python.exe -m pytest backend/tests

# Docker Compose syntax check
docker compose config --quiet
```

---

## 12. PDF Report Generation

Reports are built in the browser via `src/utils/reports/reportDataBuilder.js` and `src/utils/reports/pdfGenerator.js` (`jsPDF` + `jsPDF-AutoTable`) with dynamic imports so PDF libraries (`854.07 kB` across 4 chunks) load only when generating or downloading a report. All 5 report types match the in-app A4 preview, use descriptive filenames (`FinSight_<Company>_<FY>_<ReportType>.pdf`), preserve `Missing` vs `0`, and include educational-use disclaimers.

---

## 13. Screenshots

Automated screenshot capture was blocked in this environment (`DevToolsActivePort` ENOENT). See the manual capture checklist and safety guidelines in [`docs/screenshots/README.md`](docs/screenshots/README.md).

---

## 14. Known Limitations

- `localStorage` JWT storage (`src/services/tokenStorage.js`) is dev-friendly but XSS-accessible; migrate to `HttpOnly; Secure; SameSite` cookies + CSRF protection before high-security public launches.
- Edge TLS termination, HSTS, distributed/WAF rate limiting, and secret-manager injection must be configured at the cloud/proxy layer.
- Frontend calculation engines use JS IEEE-754 `Number` precision (negligible at corporate ₹ Cr scale; exact `BigInt` string arithmetic is used in `statementMapper.js` and `Decimal` in FastAPI).
- Backend `balance_sheets` folds `intangible_assets` into `other_non_current_assets`.
- `report_metadata` table exists in PostgreSQL without REST endpoints yet (PDF generation is client-side).
- CSV import operates in demo mode only (authenticated statement sync uses the Three-Statement Editor or migration modal).
- Full-stack `docker compose up` runtime probe and public cloud deployment were not performed in Phase 9C.

---

## 15. Future Enhancements

- HttpOnly cookie authentication with CSRF tokens and refresh-token rotation.
- Server-side `report_metadata` endpoints and optional S3/object-storage archival.
- Direct authenticated CSV statement import and audit-log history.
- Automated Playwright/Cypress browser E2E CI pipeline in GitHub Actions.
- Optional read-only peer sector benchmark feeds.

---

## 16. Project Documentation & Author

- **Author:** Subhaharini — [github.com/subhaharini-code/FinSight](https://github.com/subhaharini-code/FinSight)
- **Docs Index:**
  - [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)
  - [`docs/FINANCIAL_ENGINE.md`](docs/FINANCIAL_ENGINE.md)
  - [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md)
  - [`docs/architecture/system-architecture.md`](docs/architecture/system-architecture.md)
  - [`docs/architecture/database-erd.md`](docs/architecture/database-erd.md)
  - [`docs/architecture/application-workflow.md`](docs/architecture/application-workflow.md)
  - [`docs/PHASE_9B_AUDIT_REPORT.md`](docs/PHASE_9B_AUDIT_REPORT.md)
  - [`docs/PHASE_9C_DEPLOYMENT_REPORT.md`](docs/PHASE_9C_DEPLOYMENT_REPORT.md)
  - [`docs/FINAL_PROJECT_REPORT.md`](docs/FINAL_PROJECT_REPORT.md)
