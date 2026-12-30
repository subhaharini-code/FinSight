# FinSight — Database Entity-Relationship Diagram (PostgreSQL 16)

This ER diagram matches the **actual SQLAlchemy 2.0 models** in `backend/app/models/` and Alembic revision `0002_add_financial_year_dates`.

> **Note:** Monetary columns in `income_statements`, `balance_sheets`, and `cash_flow_statements` use `Numeric(18, 4)` and are **nullable** so missing disclosures stay distinct from explicit `0.0000`. All foreign keys use `ON DELETE CASCADE`.

```mermaid
erDiagram
    users ||--o{ companies : "owns (owner_user_id)"
    users ||--o{ saved_scenarios : "owns (owner_user_id)"
    users ||--o{ report_metadata : "owns (owner_user_id)"

    companies ||--o{ financial_years : "has (company_id)"
    companies ||--o{ saved_scenarios : "has (company_id)"
    companies ||--o{ report_metadata : "has (company_id)"

    financial_years ||--o| income_statements : "1-to-1 (financial_year_id)"
    financial_years ||--o| balance_sheets : "1-to-1 (financial_year_id)"
    financial_years ||--o| cash_flow_statements : "1-to-1 (financial_year_id)"

    users {
        int id PK
        varchar_120 name "NOT NULL"
        varchar_255 email UK "NOT NULL, INDEX"
        varchar_255 hashed_password "NOT NULL (bcrypt)"
        timestamp created_at
    }

    companies {
        int id PK
        int owner_user_id FK "-> users.id CASCADE"
        varchar_200 name "NOT NULL, INDEX"
        varchar_120 industry "NOT NULL, INDEX"
        text description "NULL"
        varchar_150 location "NULL"
        int incorporation_year "NULL"
        varchar_255 website "NULL"
        varchar_16 ticker "NULL"
        timestamp created_at
        timestamp updated_at
    }

    financial_years {
        int id PK
        int company_id FK "-> companies.id CASCADE"
        varchar_32 fiscal_year "NOT NULL, UQ with company_id"
        date start_date "NULL (added in 0002)"
        date end_date "NULL (added in 0002)"
        varchar_16 currency "NOT NULL default INR_CR"
        timestamp created_at
    }

    income_statements {
        int id PK
        int financial_year_id FK "UK -> financial_years.id CASCADE"
        numeric_18_4 revenue "NULL"
        numeric_18_4 cogs "NULL"
        numeric_18_4 other_operating_income "NULL"
        numeric_18_4 operating_expenses "NULL"
        numeric_18_4 depreciation_amortization "NULL"
        numeric_18_4 finance_costs "NULL"
        numeric_18_4 tax_expense "NULL"
    }

    balance_sheets {
        int id PK
        int financial_year_id FK "UK -> financial_years.id CASCADE"
        numeric_18_4 cash_and_equivalents "NULL"
        numeric_18_4 accounts_receivable "NULL"
        numeric_18_4 inventory "NULL"
        numeric_18_4 other_current_assets "NULL"
        numeric_18_4 property_plant_equipment "NULL"
        numeric_18_4 other_non_current_assets "NULL"
        numeric_18_4 accounts_payable "NULL"
        numeric_18_4 short_term_debt "NULL"
        numeric_18_4 other_current_liabilities "NULL"
        numeric_18_4 long_term_debt "NULL"
        numeric_18_4 other_non_current_liabilities "NULL"
        numeric_18_4 share_capital "NULL"
        numeric_18_4 retained_earnings "NULL"
        numeric_18_4 other_equity "NULL"
    }

    cash_flow_statements {
        int id PK
        int financial_year_id FK "UK -> financial_years.id CASCADE"
        numeric_18_4 pbt "NULL"
        numeric_18_4 depreciation_amortization "NULL"
        numeric_18_4 working_capital_changes "NULL"
        numeric_18_4 taxes_paid "NULL"
        numeric_18_4 capex "NULL"
        numeric_18_4 net_investments "NULL"
        numeric_18_4 other_investing "NULL"
        numeric_18_4 borrowings_raised "NULL"
        numeric_18_4 debt_repaid "NULL"
        numeric_18_4 equity_issued "NULL"
        numeric_18_4 dividends "NULL"
        numeric_18_4 opening_cash "NULL"
        numeric_18_4 closing_cash "NULL"
    }

    saved_scenarios {
        int id PK
        int owner_user_id FK "-> users.id CASCADE"
        int company_id FK "-> companies.id CASCADE"
        varchar_32 base_fiscal_year "NOT NULL"
        varchar_140 name "NOT NULL"
        json assumptions_json "NOT NULL (8 drivers)"
        timestamp created_at
        timestamp updated_at
    }

    report_metadata {
        int id PK
        int owner_user_id FK "-> users.id CASCADE"
        int company_id FK "-> companies.id CASCADE"
        varchar_32 fiscal_year "NOT NULL"
        varchar_64 report_type "NOT NULL"
        varchar_255 filename "NOT NULL"
        varchar_255 notes "NULL"
        timestamp created_at
    }

    alembic_version {
        varchar_32 version_num PK "0002_add_financial_year_dates"
    }
```

## Constraints & Implementation Notes

- **Unique composite constraint:** `uq_financial_years_company_fiscal_year` prevents duplicate fiscal years within the same company while allowing different companies to share labels like `FY 2025-26`.
- **One-to-one statements:** `financial_year_id` is `UNIQUE` on `income_statements`, `balance_sheets`, and `cash_flow_statements`.
- **Schema mapping note:** In the backend `balance_sheets` table, `intangible_assets` from the Phase 3 frontend form is folded into `other_non_current_assets` (see `src/services/statementMapper.js` and `docs/PHASE_9B_AUDIT_REPORT.md`).
- **Active table status:** `report_metadata` is provisioned in the schema (Phase 8A) for future server-side report history, while PDF generation and downloads currently run entirely client-side with no REST endpoint for `report_metadata`.
