# FinSight — Financial Engine Documentation

Source of truth:
- `src/utils/threeStatements.js`
- `src/utils/financialRatios.js`
- `src/utils/creditRiskEngine.js`
- `src/utils/scenarioEngine.js`
- `backend/app/services/statement_calculator.py`

> **Global Data Integrity Rule:** Missing inputs (`null`, `undefined`, `''`, SQL `NULL`) are **never** silently coerced to zero. Zero denominators safely return `null` with status `zero-denominator` (displayed as `N/A`). Figures are illustrative/user-entered and not claimed audited or regulator-verified.

---

## A. Three Financial Statements

### 1. Income Statement
- `Gross Profit = Revenue − Cost of Goods Sold`
- `EBITDA = Gross Profit + Other Operating Income − Operating Expenses`
- `EBIT = EBITDA − Depreciation & Amortization`
- `Profit Before Tax (PBT) = EBIT − Finance Costs`
- `Net Profit After Tax (PAT) = PBT − Tax Expense` *(negative tax expense represents a net tax credit)*

### 2. Balance Sheet
- `Total Current Assets = Cash & Equivalents + Accounts Receivable + Inventory + Other Current Assets`
- `Total Non-current Assets = PPE + Intangible Assets + Other Non-current Assets` *(Note: backend DB folds `intangible_assets` into `other_non_current_assets`)*
- `Total Assets = Total Current Assets + Total Non-current Assets`
- `Total Current Liabilities = Accounts Payable + Short-term Borrowings + Other Current Liabilities`
- `Total Non-current Liabilities = Long-term Debt + Other Non-current Liabilities`
- `Total Liabilities = Total Current Liabilities + Total Non-current Liabilities`
- `Total Shareholders' Equity = Share Capital + Retained Earnings + Other Equity`
- **Identity Check:** `Total Assets = Total Liabilities + Total Shareholders' Equity` (frontend tolerance: `₹0.05 Cr`). Imbalances are surfaced explicitly — never silently plugged.

### 3. Cash Flow Statement (Indirect Method)
- `Operating Cash Flow (OCF) = PBT + Depreciation & Amortization + Working Capital Changes − Taxes Paid` *(cash taxes paid tracked separately from accrual tax expense)*
- `Investing Cash Flow (ICF) = −CapEx + Net Investments + Other Investing Activities`
- `Financing Cash Flow (FCF) = Borrowings Raised − Debt Repaid + Equity Issued − Dividends Paid`
- `Net Change in Cash = OCF + ICF + FCF`
- `Closing Cash = Opening Cash + Net Change in Cash` *(cross-checked against Balance Sheet Cash & Equivalents)*

---

## B. 17 Financial Ratios (`src/utils/financialRatios.js`)

**General Notes:**
- Flow-to-stock ratios (**ROA, ROE, Asset Turnover, Inventory Turnover, Receivables Turnover**) use **average** `(opening + closing) ÷ 2` balances when prior-year data exists; otherwise they fall back to closing balance and label it explicitly.
- Interpretation tiers (`Healthy` / `Moderate` / `Concerning`) are **illustrative general corporate guidelines** — automatically suppressed (`FI / Bank — N/A`) for Banking, Financial Services, NBFC, Insurance, or Lending industries.
- Zero denominators display `N/A`; missing inputs display `Missing`.

### Liquidity (3)

| Ratio | Formula | Illustrative Guidelines | Key Missing / Assumption Note |
|---|---|---|---|
| **Current Ratio** | `Current Assets ÷ Current Liabilities` | Healthy `≥ 1.50x` · Moderate `1.10–1.49x` · Concerning `< 1.10x` | Missing CA or CL; CL = 0 → `N/A` |
| **Quick Ratio** | `(Current Assets − Inventory) ÷ Current Liabilities` | Healthy `≥ 1.00x` · Moderate `0.75–0.99x` · Concerning `< 0.75x` | Assumes other CA are reasonably liquid; missing CA, Inv, or CL |
| **Cash Ratio** | `Cash & Equivalents ÷ Current Liabilities` | Healthy `≥ 0.40x` · Moderate `0.20–0.39x` · Concerning `< 0.20x` | Missing Cash or CL; CL = 0 → `N/A` |

### Profitability (6)

| Ratio | Formula | Illustrative Guidelines | Key Missing / Assumption Note |
|---|---|---|---|
| **Gross Profit Margin** | `(Gross Profit ÷ Revenue) × 100` | Healthy `≥ 40%` · Moderate `25–39.9%` · Concerning `< 25%` | Missing GP or Revenue; Rev = 0 → `N/A` |
| **EBITDA Margin** | `(EBITDA ÷ Revenue) × 100` | Healthy `≥ 18%` · Moderate `10–17.9%` · Concerning `< 10%` | Missing EBITDA or Revenue |
| **EBIT Margin** | `(EBIT ÷ Revenue) × 100` | Healthy `≥ 14%` · Moderate `7–13.9%` · Concerning `< 7%` | Missing EBIT or Revenue |
| **Net Profit Margin** | `(PAT ÷ Revenue) × 100` | Healthy `≥ 12%` · Moderate `5–11.9%` · Concerning `< 5%` | Missing PAT or Revenue |
| **Return on Assets (ROA)** | `(PAT ÷ Avg Total Assets) × 100` | Healthy `≥ 8%` · Moderate `4–7.9%` · Concerning `< 4%` | Uses avg balance if prior FY exists, else closing fallback |
| **Return on Equity (ROE)** | `(PAT ÷ Avg Shareholders' Equity) × 100` | Healthy `≥ 15%` · Moderate `9–14.9%` · Concerning `< 9%` | Uses avg balance if prior FY exists, else closing fallback |

### Leverage (3)

| Ratio | Formula | Illustrative Guidelines | Key Missing / Assumption Note |
|---|---|---|---|
| **Debt-to-Equity** | `Total Debt ÷ Shareholders' Equity` | Healthy `≤ 0.75x` · Moderate `0.76–1.30x` · Concerning `> 1.30x` | Negative equity explicitly marked Concerning |
| **Debt Ratio** | `Total Liabilities ÷ Total Assets` | Healthy `≤ 0.50x` · Moderate `0.51–0.65x` · Concerning `> 0.65x` | Missing TL or TA; TA = 0 → `N/A` |
| **Interest Coverage** | `EBIT ÷ Finance Costs` | Healthy `≥ 4.00x` · Moderate `2.00–3.99x` · Concerning `< 2.00x` | Zero finance costs → `N/A` |

### Efficiency (3)

| Ratio | Formula | Illustrative Guidelines | Key Missing / Assumption Note |
|---|---|---|---|
| **Asset Turnover** | `Revenue ÷ Avg Total Assets` | Healthy `≥ 1.10x` · Moderate `0.70–1.09x` · Concerning `< 0.70x` | Avg balance with closing fallback |
| **Inventory Turnover** | `COGS ÷ Avg Inventory` | Healthy `≥ 4.00x` · Moderate `2.50–3.99x` · Concerning `< 2.50x` | Avg balance with closing fallback; zero inventory → `N/A` |
| **Receivables Turnover** | `Revenue (credit proxy) ÷ Avg Accounts Receivable` | Healthy `≥ 6.00x` · Moderate `4.00–5.99x` · Concerning `< 4.00x` | Uses Revenue as credit-sales proxy when undisclosed |

### Cash Flow (2)

| Ratio | Formula | Illustrative Guidelines | Key Missing / Assumption Note |
|---|---|---|---|
| **Operating Cash Flow Ratio** | `OCF ÷ Current Liabilities` | Healthy `≥ 0.70x` · Moderate `0.35–0.69x` · Concerning `< 0.35x` | Missing OCF or CL; CL = 0 → `N/A` |
| **Cash Flow to Debt** | `OCF ÷ Total Debt` | Healthy `≥ 0.35x` · Moderate `0.20–0.34x` · Concerning `< 0.20x` | Zero debt → `N/A` |

---

## C. Credit Risk Scoring Engine (`src/utils/creditRiskEngine.js`)

> **Educational-Use Disclaimer:** This is a deterministic, transparent, rule-based **educational analytical framework**. It is **not** a bank internal credit rating, Basel PD/LGD estimate, regulatory capital score, or lending decision.

- **Scale:** `0–100`, where **higher score = higher credit risk**.
- **Mapping:** Each input ratio maps deterministically via piecewise-linear interpolation between anchor points (clamped to `0–100`). Negative equity for `debtToEquity` maps directly to critical risk (`98`).
- **Missing-Data Handling:** Missing ratios and zero denominators are never coerced to zero or given a healthy score.
  - Less than **60%** total dimension weight available → returns **`Insufficient Data`**.
  - **60%–99%** weight available → renormalized across available dimensions and flagged as partial coverage.

### Dimension Weights (Sum = 100%)

| Dimension | Weight | Underlying Ratios (Sub-weights) |
|---|---:|---|
| **Leverage Risk** | `25%` | Debt-to-Equity (`60%`), Debt Ratio (`40%`) |
| **Liquidity Risk** | `20%` | Current Ratio (`45%`), Quick Ratio (`35%`), Cash Ratio (`20%`) |
| **Profitability Risk** | `20%` | Net Profit Margin (`35%`), EBITDA Margin (`25%`), ROA (`20%`), ROE (`20%`) |
| **Cash Flow Risk** | `20%` | Operating Cash Flow Ratio (`50%`), Cash Flow to Debt (`50%`) |
| **Debt Servicing Risk** | `15%` | Interest Coverage (`100%`) |

### Risk Bands

| Score Range | Classification | Meaning |
|---|---|---|
| `0–20` | **Low Risk** | Strong resilience across liquidity, margins, leverage, and cash generation |
| `21–40` | **Moderate Risk** | Generally sound profile with minor monitoring areas |
| `41–60` | **Elevated Risk** | Mixed indicators; active watch or tighter covenants suggested |
| `61–80` | **High Risk** | Material balance-sheet, liquidity, or cash-flow vulnerabilities |
| `81–100` | **Critical Risk** | Severe stress signals requiring urgent review |

---

## D. Scenario Simulator (`src/utils/scenarioEngine.js`)

Simulations run strictly on an **immutable copy** of the selected fiscal year — baseline financial statements are never modified.

### Exact 8 Supported Assumption Drivers

| Key | Description | Preset: Base | Optimistic | Pessimistic |
|---|---|---:|---:|---:|
| `revenueGrowthPct` | Revenue growth / decline `%` | `0%` | `+12%` | `-14%` |
| `cogsShiftPct` | COGS efficiency / inflation shift `%` (applied atop revenue scaling) | `0%` | `-3%` | `+5%` |
| `opexShiftPct` | Operating expense shift `%` | `0%` | `-2%` | `+4%` |
| `financeCostShiftPct` | Finance costs / interest shift `%` | `0%` | `-10%` | `+24%` |
| `debtChangePct` | Total debt (ST + LT) change `%` | `0%` | `-10%` | `+18%` |
| `currentAssetsChangePct` | Non-cash current assets (AR, Inv, Other CA) change `%` | `0%` | `+8%` | `-8%` |
| `currentLiabilitiesChangePct` | Operating current liabilities (AP, Other CL) change `%` | `0%` | `-4%` | `+12%` |
| `capexChangePct` | Capital expenditure change `%` | `0%` | `+10%` | `-15%` |

Backend validation bounds: finite numbers between `-100` and `+500` (no `null`, booleans, `NaN`, or `Infinity`).

### Double-Entry Balance-Sheet Reconciliation

- `ΔCash = ΔPAT + ΔDebt + ΔOperating CL − ΔNon-cash CA − ΔCapEx`
- `ΔAssets = ΔCash + ΔNon-cash CA + ΔCapEx = ΔPAT + ΔDebt + ΔOperating CL = Δ(Liabilities + Equity)`
- Effective base-year tax rate applies to positive simulated PBT (capped at `45%`; `25%` fallback if base PBT ≤ `0`; `0` tax if simulated PBT ≤ `0`).
- Taxes Paid adjust by `ΔTax Expense`, and Working Capital Changes adjust by `ΔOperating CL − ΔNon-cash CA` (plus any tax-clamp offset so Cash Flow closing cash remains reconciled with Balance Sheet cash).
- Reuses `buildThreeStatementModel`, `computeCompanyRatioSeries`, and `assessCreditRiskForYear` directly to recompute ratios and risk scores without code duplication.
