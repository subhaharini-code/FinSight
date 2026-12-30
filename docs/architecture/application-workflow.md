# FinSight — Application Workflow

End-to-end user and data flow across authentication, company setup, statement modeling, analytics, scenario stress testing, and PDF export.

```mermaid
flowchart LR
    A["Open FinSight"] --> B{"Choose Mode"}
    B -->|"Demo Mode"| C["Seeded localStorage Portfolio"]
    B -->|"Sign Up / Sign In"| D["POST /api/auth/register & /login"]
    D --> E["Receive JWT Bearer Token"]
    E --> F["GET /api/auth/me (Session Restore)"]
    F --> G["Create / Select Company"]
    C --> G

    G --> H["Create Financial Year (e.g. FY 2025-26)"]
    H --> I["Enter Three Financial Statements (Income, Balance Sheet, Cash Flow)"]
    I --> J["Validate Identities & Reconciliations (No Auto-Plugs)"]
    J --> K["Calculate 17 Financial Ratios (YoY + Avg Balances)"]
    K --> L["Compute Educational Credit Risk Score (0-100)"]
    K --> M["Compare 2-4 Companies (Benchmarking)"]
    L --> N["Simulate 8 Scenario Drivers (Immutable Double-Entry)"]
    N --> O["Save Custom Scenario (PostgreSQL or localStorage)"]
    L --> P["Preview & Export A4 PDF Report (Dynamic jsPDF)"]
    N --> P
```

## Authentication & Persistence Sequence

```mermaid
sequenceDiagram
    participant U as User Browser
    participant FE as React App + AuthContext
    participant API as FastAPI Backend
    participant DB as PostgreSQL 16

    U->>FE: Submit email & password
    FE->>API: POST /api/auth/login
    API->>DB: Lookup user by normalized email
    DB-->>API: User record (bcrypt hash)
    API->>API: Verify bcrypt + sign HS256 JWT (sub, exp, iat, type=access)
    API-->>FE: 200 OK (access_token, user)
    FE->>API: GET /api/companies (Authorization: Bearer JWT)
    API->>API: Verify JWT + scope query to current_user.id
    API->>DB: SELECT companies WHERE owner_user_id = ?
    DB-->>API: User's companies only
    API-->>FE: 200 OK JSON array
```

## Key Data Integrity Safeguards

- **Null vs zero preservation:** Omitted statement values remain `NULL` / `Missing` everywhere — never coerced to `0`.
- **Immutable scenario modeling:** Scenario simulations operate strictly on an in-memory copy of the base fiscal year; stored statements are never altered.
- **Explicit legacy migration:** When signing in with existing local demo records, FinSight never auto-overwrites PostgreSQL data; migration requires explicit review and confirmation through dedicated modals (`Companies`, `Financial Years`, `Statements`, `Scenarios`).
