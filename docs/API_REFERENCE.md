# FinSight — REST API Reference

Source of truth: actual FastAPI routers in `backend/app/routers/` and Pydantic v2 schemas in `backend/app/schemas/`.

- **Local Base URL:** `http://127.0.0.1:8000`
- **Interactive OpenAPI Docs:** `/docs` (Swagger UI) and `/redoc` (ReDoc)
- **Authentication:** `Authorization: Bearer <access_token>` (HS256 JWT with `sub`, `exp`, `iat`, `type="access"`).
- **Ownership Isolation:** All `/api/companies/**` routes derive ownership strictly from the verified JWT. Unknown IDs or resources owned by another user return `404 Not Found`.
- **Payload Strictness:** Request schemas use `extra="forbid"`, rejecting unknown fields such as client-supplied `owner_user_id` or `company_id` with `422 Unprocessable Entity`. Raw JSON `NaN`/`Infinity`/`-Infinity` tokens also return clean `422` JSON responses.

---

## 1. Meta & Health

### `GET /`
- **Auth:** Public
- **Purpose:** Returns API metadata (`name`, `version`, `environment`, `docs_url`, `health_url`, `message`).

### `GET /api/health`
- **Auth:** Public
- **Purpose:** Checks API liveness and executes a live database connectivity probe.
- **Response (`200 OK`):**
```json
{
  "status": "ok",
  "app_name": "FinSight API",
  "version": "0.1.0-phase8a",
  "database_dialect": "postgresql",
  "database_connected": true,
  "database_detail": null,
  "timestamp": "2026-12-30T07:30:00Z"
}
```
When the database is unreachable, `status` reports `"degraded"` and `database_connected` is `false`.

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/register`
- **Auth:** Public
- **Status:** `201 Created`
- **Validation:** `name` (`2–120` chars), valid unique `email` (normalized lowercase), `password` (`8–72` chars, max 72 UTF-8 bytes, must include uppercase, lowercase, digit, and special character).
- **Request:**
```json
{
  "name": "Ananya Deshmukh",
  "email": "ananya@finsight.demo",
  "password": "StrongPassword@2026"
}
```
- **Response (`201 Created`):** User profile (`id`, `name`, `email`, `created_at`) — never returns `hashed_password`.
- **Errors:** `409 Conflict` (duplicate email), `422` (validation / weak password).

### `POST /api/auth/login`
- **Auth:** Public
- **Status:** `200 OK`
- **Request:** `{ "email": "ananya@finsight.demo", "password": "StrongPassword@2026" }`
- **Response (`200 OK`):**
```json
{
  "access_token": "<jwt-bearer-token>",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": 1,
    "name": "Ananya Deshmukh",
    "email": "ananya@finsight.demo",
    "created_at": "2026-12-30T07:30:00Z"
  }
}
```
- **Errors:** `401 Unauthorized` (invalid email or password), `422`.

### `GET /api/auth/me`
- **Auth:** Bearer JWT required
- **Status:** `200 OK`
- **Response:** `UserResponse` (`id`, `name`, `email`, `created_at`).
- **Errors:** `401 Unauthorized` (missing, expired, invalid signature, or non-access token).

---

## 3. Company Management (`/api/companies`)

All endpoints require Bearer JWT authentication (`401` if unauthenticated).

| Method | Endpoint | Status | Purpose | Errors |
|---|---|---|---|---|
| `POST` | `/api/companies` | `201` | Create company owned by current user | `401`, `409` (duplicate name in account), `422` |
| `GET` | `/api/companies` | `200` | List user's companies; optional `?industry=` & `?search=` query filters | `401` |
| `GET` | `/api/companies/{company_id}` | `200` | Retrieve single owned company | `401`, `404` |
| `PUT` | `/api/companies/{company_id}` | `200` | Update owned company fields | `401`, `404`, `409`, `422` |
| `DELETE` | `/api/companies/{company_id}` | `204` | Delete company (cascades FYs, statements, scenarios) | `401`, `404` |

**Example `POST /api/companies` Request:**
```json
{
  "name": "Aurum Precision Industries Ltd.",
  "industry": "Industrial Manufacturing",
  "description": "Precision CNC tooling and alloy components for Tier-1 OEMs.",
  "location": "Pune, Maharashtra",
  "incorporation_year": 1998,
  "website": "https://aurumprecision.demo",
  "ticker": "AURUM"
}
```
`Response`: `id`, `owner_user_id`, `name`, `industry`, `description`, `location`, `incorporation_year`, `website`, `ticker`, `created_at`, `updated_at`.

---

## 4. Financial Years (`/api/companies/{company_id}/financial-years`)

All endpoints require Bearer JWT and ownership of `company_id`.

| Method | Endpoint | Status | Purpose | Errors |
|---|---|---|---|---|
| `POST` | `/api/companies/{company_id}/financial-years` | `201` | Add financial year to owned company | `401`, `404`, `409` (duplicate FY), `422` |
| `GET` | `/api/companies/{company_id}/financial-years` | `200` | List financial years ordered by `fiscal_year` | `401`, `404` |
| `GET` | `/api/companies/{company_id}/financial-years/{financial_year_id}` | `200` | Retrieve single financial year | `401`, `404` |
| `PUT` | `/api/companies/{company_id}/financial-years/{financial_year_id}` | `200` | Update FY label, dates, or currency | `401`, `404`, `409`, `422` |
| `DELETE` | `/api/companies/{company_id}/financial-years/{financial_year_id}` | `204` | Delete FY (cascades linked statements) | `401`, `404` |

**Example `POST` Request:**
```json
{
  "fiscal_year": "FY 2025-26",
  "start_date": "2025-04-01",
  "end_date": "2026-03-31",
  "currency": "INR_CR"
}
```
Fiscal year labels canonicalize to `FY YYYY-YY` (consecutive years) or `FY YYYY`. `start_date` and `end_date` must either both be omitted or satisfy `start_date < end_date`.

---

## 5. Three Financial Statements

Base prefix: `/api/companies/{company_id}/financial-years/{financial_year_id}`  
All 9 endpoints require Bearer JWT (`401`) and return `404` for unowned/missing parent resources or missing statement records on `GET`/`DELETE`. Monetary fields accept exact `Decimal` strings (`Numeric(18, 4)`), reject booleans/NaN/Infinity (`422`), and preserve `null` distinctly from `0.0000`.

### 5.1 Income Statement
- `PUT .../income-statement` (`200 OK`) — Upsert; omitted fields remain unchanged on update (or `NULL` on create), explicit `null` clears to `NULL`.
- `GET .../income-statement` (`200 OK`) — Stored lines + `computed` (`gross_profit`, `ebitda`, `ebit`, `pbt`, `pat`), `margins` (`gross_margin_pct`, `ebitda_margin_pct`, `ebit_margin_pct`, `net_margin_pct`), and `validation`.
- `DELETE .../income-statement` (`204 No Content`).

```json
{
  "revenue": "248.6000",
  "cogs": "125.8000",
  "other_operating_income": "6.8000",
  "operating_expenses": "76.4000",
  "depreciation_amortization": "8.3000",
  "finance_costs": "6.5000",
  "tax_expense": "2.2000"
}
```

### 5.2 Balance Sheet
- `PUT .../balance-sheet` (`200 OK`) — Never auto-balances user inputs; reports exact `Assets − (Liabilities + Equity)` variance in `computed` and `validation`.
- `GET .../balance-sheet` (`200 OK`) — Stored lines + subtotals, total debt, balance difference, balance status, and `validation`.
- `DELETE .../balance-sheet` (`204 No Content`).

Fields: `cash_and_equivalents`, `accounts_receivable`, `inventory`, `other_current_assets`, `property_plant_equipment`, `other_non_current_assets`, `accounts_payable`, `short_term_debt`, `other_current_liabilities`, `long_term_debt`, `other_non_current_liabilities`, `share_capital`, `retained_earnings`, `other_equity`.

### 5.3 Cash Flow Statement (Indirect Method)
- `PUT .../cash-flow-statement` (`200 OK`) — Never inserts artificial plugs; validates net cash change, closing cash, Balance Sheet cash link, and Income Statement PBT link.
- `GET .../cash-flow-statement` (`200 OK`) — Stored lines + OCF, ICF, FCF, net cash change, closing cash reconciliation, cross-statement checks, and `validation`.
- `DELETE .../cash-flow-statement` (`204 No Content`).

Fields: `pbt`, `depreciation_amortization`, `working_capital_changes`, `taxes_paid`, `capex`, `net_investments`, `other_investing`, `borrowings_raised`, `debt_repaid`, `equity_issued`, `dividends`, `opening_cash`, `closing_cash`.

---

## 6. Saved Scenarios (`/api/companies/{company_id}/scenarios`)

All endpoints require Bearer JWT (`401`) and enforce company + user ownership (`404`).

| Method | Endpoint | Status | Purpose | Errors |
|---|---|---|---|---|
| `POST` | `/api/companies/{company_id}/scenarios` | `201` | Save custom scenario assumptions (omitted drivers default to `0.0`) | `401`, `404`, `422` |
| `GET` | `/api/companies/{company_id}/scenarios` | `200` | List saved scenarios (`?base_fiscal_year=`, `?limit=50` [1–200], `?offset=0`) | `401`, `404`, `422` |
| `GET` | `/api/companies/{company_id}/scenarios/{scenario_id}` | `200` | Retrieve single saved scenario | `401`, `404` |
| `PUT` | `/api/companies/{company_id}/scenarios/{scenario_id}` | `200` | Partial update (preserves omitted fields and omitted drivers) | `401`, `404`, `422` |
| `DELETE` | `/api/companies/{company_id}/scenarios/{scenario_id}` | `204` | Delete saved scenario | `401`, `404` |

**Exact 8 Assumption Keys (`-100` to `500`, finite numbers only, no `null`/booleans):**
```json
{
  "name": "Optimistic FY26 Expansion",
  "base_fiscal_year": "FY 2025-26",
  "assumptions_json": {
    "revenueGrowthPct": 12,
    "cogsShiftPct": -3,
    "opexShiftPct": -2,
    "financeCostShiftPct": -10,
    "debtChangePct": -10,
    "currentAssetsChangePct": 8,
    "currentLiabilitiesChangePct": -4,
    "capexChangePct": 10
  }
}
```
Note: Scenario outputs/projections are **not** stored in the database; the frontend recalculates them dynamically from the base financial year using `src/utils/scenarioEngine.js`.

---

## Common Error Codes

| Code | Meaning |
|---|---|
| `401 Unauthorized` | Missing, malformed, expired, or wrong-type JWT token, or invalid login credentials |
| `404 Not Found` | Resource missing or owned by a different user (prevents resource enumeration) |
| `409 Conflict` | Duplicate email, duplicate company name in user's account, or duplicate fiscal year in company |
| `422 Unprocessable Entity` | Pydantic validation failure, extra/forbidden field, invalid decimal, disallowed negative, out-of-range assumption, or `NaN`/`Infinity` |
