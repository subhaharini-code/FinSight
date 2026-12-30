# FinSight – Final Project Report (Phase 9D)

**Project:** FinSight – Corporate Financial Analysis & Credit Risk Intelligence Platform  
**Repository:** <https://github.com/subhaharini-code/FinSight>  
**Branch:** `main`  
**Date:** 2026-12-30  
**Status:** Phases 1–9D implemented locally (Phases 9B, 9C, and 9D uncommitted awaiting review and approval). No public cloud deployment has been performed.

---

## 1. Project Overview

FinSight is a full-stack corporate financial analysis and educational credit risk intelligence platform designed for financial modeling, statement validation, ratio analysis, peer benchmarking, scenario stress testing, and executive A4 PDF reporting inside a warm ivory, cream, beige, copper, and espresso light theme.

## 2. Problem Solved

Traditional corporate financial review relies on fragmented spreadsheets prone to silent zero-coercion of missing figures, unbalanced balance sheets, opaque risk scores, and inconsistent multi-year comparisons. FinSight unifies these workflows with strict data integrity (`null` vs `0`, zero-denominator safety, immutable scenario modeling, no silent plugs) and multi-user backend persistence.

## 3. Complete Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, Recharts, Framer Motion 11, Lucide React, `jsPDF` + `jsPDF-AutoTable`.
- **Backend:** Python 3.11+ (`3.12` Docker / `3.14` local venv), FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Alembic, `PyJWT`, `bcrypt`.
- **Database:** PostgreSQL 16 (`psycopg` v3), 9 normalized tables, nullable `Numeric(18, 4)` columns.
- **Containers:** Docker Compose, `backend/Dockerfile` (`python:3.12-slim`, non-root UID `10001`), multi-stage `Dockerfile` (`node:22-alpine` → `nginxinc/nginx-unprivileged:1.27-alpine`, non-root UID `101`, port `8080`).

## 4. Architecture

- **System Architecture:** [`docs/architecture/system-architecture.md`](./architecture/system-architecture.md)
- **PostgreSQL ERD:** [`docs/architecture/database-erd.md`](./architecture/database-erd.md)
- **Application Workflow:** [`docs/architecture/application-workflow.md`](./architecture/application-workflow.md)
- **Dual Persistence Modes:** Strictly isolated Offline Demo Mode (`localStorage`) and Authenticated PostgreSQL Mode (`FastAPI + JWT`), with explicit review-before-import migration modals for legacy local records.

## 5. Frontend Capabilities

- 10 responsive views with route-level `React.lazy()` + `<Suspense>` code splitting (`Overview`, `Companies`, `Company Profile`, `Financial Statements`, `Ratio Analysis`, `Risk Analysis`, `Benchmarking`, `Scenario Simulator`, `Reports`, `Settings`).
- Framer Motion choreography respecting reduced-motion preferences.
- Dynamic `import()` for `pdfGenerator.js` keeping `854.07 kB` of PDF libraries off initial page load.
- Production entry chunk reduced from `1,688.99 kB` (gzip `482.29 kB`) to **`293.91 kB`** (gzip **`77.63 kB`**) — **-82.6%** with zero `>500 kB` Vite chunk warnings.

## 6. Backend Capabilities

- Full REST API documented in [`docs/API_REFERENCE.md`](./API_REFERENCE.md): Health/Meta, Auth (`register`, `login`, `me`), Companies (CRUD + search/industry filter), Financial Years (CRUD + canonical formatting + date checks), Three Financial Statements (9 `PUT`/`GET`/`DELETE` endpoints with pure `Decimal` calculator), and Saved Scenarios (CRUD + pagination/filtering + 8-driver validation).
- Clean `422` handling for invalid decimals, forbidden extra fields (`owner_user_id`/`company_id`), and raw JSON `NaN`/`Infinity`/`-Infinity` tokens.

## 7. PostgreSQL Schema

Managed strictly via Alembic (`0001_initial_schema` → `0002_add_financial_year_dates`, zero `create_all()` in startup code):
`users`, `companies`, `financial_years`, `income_statements`, `balance_sheets`, `cash_flow_statements`, `saved_scenarios`, `report_metadata`, and `alembic_version`. All monetary columns use nullable `Numeric(18, 4)` with `ON DELETE CASCADE` hierarchy integrity.

## 8. Financial Analysis Functionality

Detailed in [`docs/FINANCIAL_ENGINE.md`](./FINANCIAL_ENGINE.md):
- **Income Statement:** Gross Profit, EBITDA, EBIT, PBT, PAT + margins.
- **Balance Sheet:** Current/Non-current Assets, Liabilities, Equity, `Assets = Liabilities + Equity` variance reporting (no auto-plugging).
- **Cash Flow Statement (Indirect):** OCF, ICF, FCF, Net Change in Cash, Closing Cash reconciliation, and cross-statement checks.
- **17 Financial Ratios:** Liquidity (3), Profitability (6), Leverage (3), Efficiency (3), Cash Flow (2), with average vs closing balance notes, YoY deltas, zero-denominator `N/A` safety, and Bank/NBFC threshold suppression.

## 9. Credit Risk Scoring

Deterministic, rule-based **`0–100` educational scoring model** (higher score = higher risk): Leverage (`25%`), Liquidity (`20%`), Profitability (`20%`), Cash Flow (`20%`), Debt Servicing (`15%`). Five risk bands (`0–20` Low, `21–40` Moderate, `41–60` Elevated, `61–80` High, `81–100` Critical), piecewise-linear ratio anchors, `< 60%` coverage reported as `Insufficient Data`, and full traceability to underlying ratios. Explicitly not a regulated bank credit rating or actual PD model.

## 10. Scenario Simulation

Eight percentage-shift drivers (`revenueGrowthPct`, `cogsShiftPct`, `opexShiftPct`, `financeCostShiftPct`, `debtChangePct`, `currentAssetsChangePct`, `currentLiabilitiesChangePct`, `capexChangePct`) across Base, Optimistic, Pessimistic, and Custom saved scenarios. Operates on immutable copies with double-entry balance-sheet reconciliation (`ΔCash` absorbs `ΔPAT + ΔDebt + ΔOpCL − ΔNonCashCA − ΔCapEx`) and recomputes ratios and risk scores via the shared Phase 3–5 engines.

## 11. Authentication & Security

- `bcrypt` password hashing + strong password policy (`8–72` chars, upper/lower/digit/special).
- `HS256` JWTs with locked `sub`, `exp`, `iat`, and `type="access"` claims; strict per-user ownership isolation (`404` on cross-user access).
- Production fail-fast guard in `backend/app/core/config.py` rejects `DEBUG=true`, default/short/placeholder `JWT_SECRET_KEY`, and wildcard `*` CORS origins when `ENVIRONMENT=production`.
- Baseline Nginx headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, conservative CSP), `server_tokens off`, `client_max_body_size 2m`, and `/api/auth/` rate limiting.
- External company URLs sanitized to `http:` / `https:` with `rel="noopener noreferrer"`.

## 12. Testing & Verification Results (Phase 9D Final Run)

| Check | Result | Details |
|---|---|---|
| Backend `pytest` (with live PostgreSQL) | **PASS** | **`77 passed, 0 failed, 1 upstream warning`** (`31.90s`), including `test_alembic_upgrade_head_postgresql` |
| Live API `/api/health` | **PASS** | `200 OK`, `status: "ok"`, `database_dialect: "postgresql"`, `database_connected: true` |
| Frontend regression suites (Phases 2–9B) | **PASS** | **`517 assertions passed, 0 failed`** across 13 suites |
| Production Vite build (`npm run build`) | **PASS** | Built in `8.55s`, entry chunk `293.91 kB` (gzip `77.63 kB`), zero warnings |
| Docker Compose validation (`docker compose config`) | **PASS** | Exit code `0` |
| Container image builds (Phase 9C) | **PASS** | `finsight-backend:latest` (`321 MB`, UID `10001`), `finsight-frontend:latest` (`79.4 MB`, UID `101`, `nginx -t` OK) |
| Documentation secret scan & internal link check | **PASS** | Zero secrets detected; all markdown links resolve |
| Automated browser screenshots | **BLOCKED** | Chrome `DevToolsActivePort` ENOENT; checklist documented in [`docs/screenshots/README.md`](./screenshots/README.md) |

## 13. Docker & Deployment Readiness

See [`docs/DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) and [`docs/PHASE_9C_DEPLOYMENT_REPORT.md`](./PHASE_9C_DEPLOYMENT_REPORT.md). Full-stack `docker compose up` runtime execution and public cloud deployment were intentionally left unperformed pending user approval and edge TLS configuration.

## 14. Known Limitations

- `localStorage` JWT storage (`src/services/tokenStorage.js`) should migrate to `HttpOnly; Secure; SameSite` cookies + CSRF protection for high-security production deployments.
- Edge HTTPS/TLS termination, HSTS, distributed WAF rate limiting, private DB VPC networking, and secret-manager injection are external deployment steps.
- JS IEEE-754 `Number` precision in frontend engines (exact `BigInt` strings used in `statementMapper.js`; `Decimal` used in FastAPI).
- Backend `balance_sheets` folds `intangible_assets` into `other_non_current_assets`.
- `report_metadata` table has no REST endpoints yet (PDF exports run client-side).
- CSV import is supported in demo mode only.
- Automated Chrome screenshot capture was blocked (`DevToolsActivePort` ENOENT).

## 15. Future Improvements

- HttpOnly cookie sessions with CSRF tokens and refresh-token rotation.
- Server-side `report_metadata` history endpoints and optional cloud object-storage archival.
- Direct authenticated CSV statement import and audit logging.
- GitHub Actions CI pipeline running pytest, frontend suites, Vite build, and Playwright E2E.

## 16. Final Project Status

FinSight has completed **Phases 1 through 9D** locally with verified tests, clean production builds, container definitions, architecture diagrams, API/financial engine references, and recruiter-ready documentation.

---

## Recruiter-Friendly Resume Summary

> **FinSight – Corporate Financial Analysis & Credit Risk Intelligence Platform**  
> *Technologies:* React, JavaScript, Tailwind CSS, Recharts, Framer Motion, Python, FastAPI, Pydantic, SQLAlchemy 2.0, Alembic, PostgreSQL 16, PyJWT, bcrypt, jsPDF, Docker, Nginx.
>
> - Engineered a full-stack financial analytics platform with dual persistence modes (offline `localStorage` demo mode and JWT-authenticated PostgreSQL backend) enforcing strict per-user multi-tenant ownership isolation across companies, fiscal years, three financial statements, and saved scenarios.
> - Implemented exact `Decimal` (`Numeric(18,4)`) accounting APIs preserving `NULL` vs `0`, validating Balance Sheet and Indirect Cash Flow reconciliations without silent plugs, computing 17 financial ratios (with Bank/NBFC guardrails and YoY deltas), and scoring corporate credit risk via a transparent, explainable `0–100` educational model.
> - Built an immutable double-entry scenario simulator with 8 macroeconomic/operating drivers and on-demand multi-page A4 PDF report generation; optimized frontend delivery via route-level `React.lazy()` code splitting and dynamic PDF imports, cutting the main entry chunk by `82.6%` (`1,689 kB` → `294 kB`).
> - Containerized the stack with non-root FastAPI and unprivileged Nginx Dockerfiles, added baseline security headers and auth rate limiting, and verified with `77` backend pytest tests (including live PostgreSQL migrations) and `517` frontend regression assertions.
