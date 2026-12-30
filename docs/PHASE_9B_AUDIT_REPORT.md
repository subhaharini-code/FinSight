# FinSight — Phase 9B: Financial Accuracy, Security & Reliability Audit Report

**Date:** 2026-12-30  
**Repository:** `D:\FinSight` (`main`)  
**Scope:** Financial accuracy, authentication/authorization security, API validation, database reliability, and frontend state/security hardening.

> **Disclaimer:** The FinSight Credit Risk Scoring Engine is an **illustrative educational analytical score (0–100)**, **not** a regulated bank credit rating, Basel probability of default (PD), or lending approval decision.

---

## 1. Executive Summary

Phase 9B audited both the FastAPI/PostgreSQL backend and the React/Vite frontend. Three genuine security hardening gaps were identified and fixed with minimal, backward-compatible edits plus targeted regression tests. Two architectural limitations (JS `Number` precision at `10^14` scale and development-only `localStorage` JWT persistence) were confirmed, quantified, and documented without unnecessary rewrites.

| Domain | Classification | Summary |
|---|---|---|
| Income / Balance Sheet / Cash Flow Formulas | **PASS** | Exact formulas verified; no auto-plugs; `NULL` strictly distinct from `0`. |
| 17 Financial Ratios & Bank/FI Guardrail | **PASS** | Zero denominators return `N/A`; missing inputs stay `Missing`; FI thresholds suppressed. |
| Credit Risk Engine (0–100) | **PASS** | Deterministic, monotonic, negative equity = `98`, `<60%` weight = `Insufficient Data`. |
| Scenario Engine (8 drivers) | **PASS** | Immutable, deterministic, double-entry balanced; invalid inputs rejected. |
| Decimal Precision (`Numeric(18,4)` vs JS `Number`) | **NEEDS ATTENTION** | Backend/mappers exact (`BigInt`/`Decimal`); calc engines use JS `Number` (~15–17 digits). |
| Production Config Guard (`config.py`) | **FIXED** | Added startup validator rejecting insecure JWT secret, `DEBUG=True`, or `*` CORS in production. |
| JWT Claims & Type Validation (`security.py`) | **FIXED** | Locked `sub`/`exp`/`iat`/`type="access"` claims; enforced `require=["exp","sub"]` and `type=="access"`. |
| External Website URL Sanitization | **FIXED** | Hardened `formatWebsiteHref()` to allow strictly `http:`/`https:` and added `rel="noopener noreferrer"`. |
| Authorization & Multi-User Isolation | **PASS** | All routes enforce server-side ownership and return `404` on cross-user/cross-company access. |
| SQL Injection & Error Leakage | **PASS** | Parameterized SQLAlchemy queries only; zero `eval`/`innerHTML`/`dangerouslySetInnerHTML`; safe `422` for `NaN`/`Infinity`/malformed JSON. |
| Live PostgreSQL Re-run (2026-12-30) | **NOT TESTED** | Docker Desktop daemon was offline during Phase 9B re-run (`test_alembic_upgrade_head_postgresql` skipped). Prior Phase 9A run (2026-12-29) passed `73/73` pytest & `60/60` live E2E against PostgreSQL 16. |
| Browser Click-Through QA | **NOT TESTED** | Automated browser connection unavailable (`DevToolsActivePort` not enabled on Chrome host). |
| `localStorage` JWT Token Storage | **NEEDS ATTENTION** | Development-only abstraction; XSS-exposed. Migrate to `HttpOnly; Secure; SameSite` cookies + CSRF for production. |

---

## 2. Files & Modules Inspected

- **Backend:** `backend/app/main.py`, `backend/app/core/config.py`, `backend/app/core/security.py`, `backend/app/services/auth_service.py`, `backend/app/services/company_service.py`, `backend/app/services/financial_year_service.py`, `backend/app/services/statement_calculator.py`, `backend/app/services/statement_service.py`, `backend/app/services/saved_scenario_service.py`, `backend/app/services/db_health.py`, `backend/app/models/`, `backend/app/schemas/`, `backend/tests/`.
- **Frontend:** `src/App.jsx`, `src/context/AuthContext.jsx`, `src/services/apiClient.js`, `src/services/apiConfig.js`, `src/services/tokenStorage.js`, `src/services/decimalUtils.js`, `src/services/statementMapper.js`, `src/services/scenarioMapper.js`, `src/services/financialHydrator.js`, `src/utils/threeStatements.js`, `src/utils/financialRatios.js`, `src/utils/creditRiskEngine.js`, `src/utils/scenarioEngine.js`, `src/utils/csvParser.js`, `src/utils/financialMetrics.js`, `src/components/companies/CsvImportModal.jsx`, `src/pages/CompanyProfilePage.jsx`.

---

## 3. Financial Accuracy Findings

- **Income Statement (`PASS`):** `GP = Revenue - COGS`, `EBITDA = GP + Other OpInc - OpEx`, `EBIT = EBITDA - D&A`, `PBT = EBIT - Finance Costs`, `PAT = PBT - Tax`. Missing inputs propagate as `null`/`Missing`.
- **Balance Sheet (`PASS`):** Current + Non-current Assets vs Current + Non-current Liabilities + Equity verified; imbalances are flagged (`isBalanced = false`, exact diff) with zero auto-plugging.
- **Cash Flow (`PASS`):** Indirect method preserves outflows (`taxesPaid`, `capex`, `debtRepaid`, `dividendsPaid`) subtracted cleanly; `closingCash = openingCash + OCF + ICF + FCF`; cross-statement consistency checks BS Cash and IS PBT.
- **17 Financial Ratios (`PASS`):** Verified zero denominators return `N/A` (`zero-denominator`), missing inputs stay `Missing`, negative equity is flagged, and industrial thresholds are suppressed for Banks/FIs/NBFCs.
- **Credit Risk Engine (`PASS`):** Deterministic piecewise-linear interpolation across 5 weighted dimensions (Leverage 25%, Liquidity 20%, Profitability 20%, Cash Flow 20%, Debt Servicing 15%); all 5 band boundaries (`0–20`, `21–40`, `41–60`, `61–80`, `81–100`) verified; negative equity maps to critical risk (`98`); `<60%` weight returns `Insufficient Data`.
- **Scenario Engine (`PASS`):** All 8 percentage levers verified deterministic, double-entry balanced, and strictly non-mutating on baseline statements.

---

## 4. Decimal Precision Findings (`NEEDS ATTENTION`)

- Backend PostgreSQL uses `Numeric(18, 4)` + Python `Decimal` (exact).
- Frontend API/mappers (`decimalUtils.js`, `statementMapper.js`) preserve exact JSON strings and use `BigInt`-scaled fixed-point addition (`addDecimalStrings('0.1001', '0.2002') === '0.3003'`).
- Frontend calculation engines (`threeStatements.js`, `financialRatios.js`, `creditRiskEngine.js`, `scenarioEngine.js`) convert to IEEE-754 `Number` (~15–17 significant digits). Values at `10^14` scale (e.g., `"99999999999999.1234"`) round to `99999999999999.12`.
- **Practical impact:** Negligible for corporate ₹ Crores reporting (typically `< 10^7 Cr`, leaving 8+ spare digits of precision). Adopting `decimal.js`/`big.js` is only warranted for multi-trillion-scale institutional accounting.

---

## 5. Authentication Findings

- **Password Security (`PASS`):** `bcrypt` (12 rounds) with random salt; plaintext never stored or returned; generic `401` on bad email/password; password strength enforced on registration.
- **JWT Claims & Verification (`FIXED`):** Updated `backend/app/core/security.py` so `create_access_token()` locks `sub`, `exp`, `iat`, and `type="access"` (preventing `extra_claims` spoofing), `decode_access_token()` enforces `options={"require": ["exp", "sub"]}`, and `get_current_user()` rejects missing/wrong `type` claims (e.g., `"refresh"`), wrong signatures, `alg: "none"`, and non-integer `sub`.
- **Production Config Fail-Fast (`FIXED`):** Updated `backend/app/core/config.py` with `@model_validator` enforcing `DEBUG=False`, unique non-placeholder `JWT_SECRET_KEY >= 32 chars`, and no wildcard `"*"` CORS origin whenever `ENVIRONMENT=production`.
- **Token Storage (`NEEDS ATTENTION`):** `tokenStorage.js` uses `localStorage` for development Bearer JWT convenience only — explicitly NOT XSS-proof for production.

---

## 6. Authorization Findings (`PASS`)

- Every user-owned resource (`companies`, `financial_years`, `income_statements`, `balance_sheets`, `cash_flow_statements`, `saved_scenarios`) enforces ownership server-side from the authenticated JWT user.
- Cross-user and cross-company lookups return `404 Not Found` (preventing ID enumeration).
- Cross-user delete cascade test (`test_deleting_user_a_company_never_affects_user_b`) verified Alice's deletion never affects Bob's records.

---

## 7. API Validation & Security Scan Findings

- **Input Validation (`PASS`):** `extra="forbid"` rejects spoofed `owner_user_id`/`company_id`/`id`; booleans rejected as numbers; `NaN`/`Infinity`/`-Infinity` return clean RFC-8259 `422` via `safe_validation_exception_handler`; malformed JSON and non-integer path IDs return `422` with zero tracebacks.
- **SQL Injection (`PASS`):** Zero raw interpolated SQL (`text(f"...")`/`execute(f"...")`) across `backend/app/`. Adversarial payloads (`"Acme'; DROP TABLE companies; --"`, `"' OR '1'='1"`) handled safely by SQLAlchemy parameterized queries.
- **Static Sink Scan (`PASS`):** Zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, `new Function`, `pickle`, `yaml.load`, or password/token `console.log()` in `src/` and `backend/app/`.
- **URL Sanitization (`FIXED`):** `formatWebsiteHref()` in `src/utils/financialMetrics.js` now rejects non-HTTP(S) schemes (`javascript:`, `data:`, `vbscript:`, `file:`) and `CompanyProfilePage.jsx` uses `rel="noopener noreferrer"`.

---

## 8. Database Reliability Findings

- SQLAlchemy 2.0 session lifecycle (`yield db; finally: db.close()`), explicit `db.rollback()` on `IntegrityError`/`SQLAlchemyError`, connection pooling with `pool_pre_ping=True`, `Numeric(18, 4)` nullable columns, unique constraints, and `ON DELETE CASCADE` verified on SQLite tests (`PASS`).
- **Live PostgreSQL (`NOT TESTED` in Phase 9B re-run):** Docker Desktop was stopped on 2026-12-30 (`npipe:////./pipe/dockerDesktopLinuxEngine` unavailable), so `test_alembic_upgrade_head_postgresql` skipped cleanly. Live PostgreSQL 16 (`finsight-postgres`, port `5433`, revision `0002_add_financial_year_dates`) was last verified green in Phase 9A (`73/73` pytest + `60/60` E2E, identical table counts before/after).

---

## 9. Frontend Security & State Reliability Findings

- **Mode & Account Isolation (`PASS`):** Separate `demoRawCompanies` and `authCompanies` state pools; per-user `localStorage` keys for selected company and migration progress; immediate clearing of authenticated pools on logout or user switch; `activeUserIdRef` discards stale in-flight responses.
- **No Silent Demo Fallback (`PASS`):** Authenticated API failures surface error banners with Retry and never substitute demo data.
- **CSV Import (`PASS`):** Rejects non-CSV extensions, missing headers, non-numeric values, disallowed negatives, `currentLiabilities === 0`, and duplicates.
- **PDF Reports (`PASS`):** Empty/missing-data companies return `{ valid: false }` cleanly without crashing or fabricating figures.

---

## 10. Issues Discovered & Fixes Implemented

1. **[FIXED — MEDIUM]** `backend/app/core/config.py`: Missing fail-fast validation for insecure defaults in `ENVIRONMENT=production` (default/short/placeholder JWT secret, `DEBUG=True`, wildcard CORS).
2. **[FIXED — LOW/MEDIUM]** `backend/app/core/security.py`: JWT lacked locked `type="access"` claim and required `exp`/`sub` decode enforcement.
3. **[FIXED — LOW]** `src/utils/financialMetrics.js` & `src/pages/CompanyProfilePage.jsx`: `formatWebsiteHref()` lacked strict `http:`/`https:` scheme validation and `rel="noopener noreferrer"`.
4. **[NEEDS ATTENTION]** JS `Number` precision boundary at `10^14` scale inside calculation engines (documented; no impact at typical ₹ Cr scale).
5. **[NEEDS ATTENTION]** `localStorage` JWT token storage is dev-only (documented; migrate to HttpOnly cookies + CSRF for production).

---

## 11. Tests Executed & Exact Results

- **Backend pytest (`backend/tests/`, incl. `test_phase9b_security_audit.py`):** **`76 passed, 1 skipped, 0 failed`** (`test_alembic_upgrade_head_postgresql` skipped because Docker Desktop was offline; `1` harmless upstream `StarletteDeprecationWarning`).
- **Frontend regression suites (Phases 2–9B, incl. new `phase9b_tests.mjs`):** **`517 passed, 0 failed`** (`36/36` new Phase 9B assertions).
- **Vite production build (`npm run build`):** **`✓ built in 11.78s`** (`2691 modules transformed`, exit code `0`).

---

## 12. Remaining Limitations & Production Security Recommendations

1. **Migrate JWT to `HttpOnly; Secure; SameSite=Lax/Strict` cookies** with CSRF protection and server-side revocation/refresh rotation before production deployment.
2. **Add API rate limiting** (e.g., `slowapi` or reverse-proxy rules) on `/api/auth/login` and `/api/auth/register`.
3. **Add automated security headers** (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, HSTS) at the reverse proxy/gateway layer.
4. **Code-split Vite bundle** (lazy-load `recharts`/`jspdf`/`framer-motion` routes) to clear the >500 kB chunk advisory.
5. **Re-run live PostgreSQL pytest + browser QA** once Docker Desktop and Chrome remote debugging (`chrome://inspect/#remote-debugging`) are started.
