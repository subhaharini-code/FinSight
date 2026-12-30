# FinSight — Screenshots Directory & Manual Capture Checklist

> **Status:** Automated screenshot capture was **blocked** in this environment because Chrome remote debugging was unavailable (`ENOENT: DevToolsActivePort` at `C:\Users\Palanisamy\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). No screenshots were fabricated.

## Safety Rules Before Capturing

- Use **Demo Mode** (logged out) with the pre-seeded **synthetic illustrative companies** (e.g., *Aurum Precision Industries Ltd.*).
- Do **not** capture real user emails, passwords, JWT tokens, `backend/.env` contents, or database credentials.
- Use a consistent desktop viewport (**`1440 × 900`**, browser zoom `100%`, Windows light theme) and hide bookmarks bar / personal browser extensions.

## Capture Checklist

| # | Suggested Filename | Route / Sidebar Tab | What to Highlight |
|---|---|---|---|
| 1 | `01-overview-dashboard.png` | `Overview` | Company selector, 4 KPI cards, Revenue & Net Profit chart, Financial Health panel, Recent Activity |
| 2 | `02-companies-management.png` | `Companies` | Search/industry filter bar, company cards/table, Add Company & CSV Import actions |
| 3 | `03-financial-statements.png` | `Financial Statements` | Income Statement, Balance Sheet (`Assets = L + E` status), Indirect Cash Flow multi-year view |
| 4 | `04-ratio-analysis.png` | `Ratio Analysis` | Category tabs, 17 ratio cards with formulas/YoY deltas, animated comparison chart |
| 5 | `05-credit-risk-analysis.png` | `Risk Analysis` | Animated `0–100` risk gauge, 5 category breakdown bars, risk drivers, methodology disclaimer |
| 6 | `06-benchmarking.png` | `Benchmarking` | 2–4 company comparison table, radar/bar charts, strongest/weakest metric highlights |
| 7 | `07-scenario-simulator.png` | `Scenario Simulator` | 8 assumption sliders, Base vs Optimistic vs Pessimistic vs Custom before/after impact |
| 8 | `08-reports-pdf-preview.png` | `Reports` | Report type selector grid, FY picker, live A4 preview sheet, Generate/Download PDF buttons |

Once captured, save the PNG files inside `docs/screenshots/` and embed them in the **Screenshots** section of the root [`README.md`](../../README.md).
