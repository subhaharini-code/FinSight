# FinSight — System Architecture

This diagram reflects the **actual implemented architecture** of FinSight across the React/Vite frontend, FastAPI REST backend, financial calculation modules, SQLAlchemy 2.0 ORM, PostgreSQL 16 database, and Docker Compose deployment layout.

## High-Level Component Architecture

```mermaid
flowchart TB
    Browser["Web Browser (Desktop / Tablet / Mobile)"]

    subgraph Frontend["React 18 + Vite 6 Frontend (Nginx unprivileged:8080 in Docker)"]
        UI["Pages & UI Components (10 Routes, Warm Ivory & Copper Theme)"]
        AuthCtx["AuthContext + Token Storage (JWT Bearer)"]
        Repo["Dual-Mode Repositories (company / FY / statement / scenario)"]
        LocalDemo["Offline Demo Mode (localStorage + Synthetic Seeds)"]
        CalcEngines["Client-Side Pure JS Financial Engines"]
        PDF["On-Demand A4 PDF Engine (jsPDF + jsPDF-AutoTable)"]
    end

    subgraph CalcDetail["Financial Calculation Modules"]
        TS["Three Statements (src/utils/threeStatements.js)"]
        Ratios["17 Financial Ratios (src/utils/financialRatios.js)"]
        Risk["Credit Risk 0-100 (src/utils/creditRiskEngine.js)"]
        Bench["Benchmarking & Scenarios (scenarioEngine.js)"]
    end

    subgraph Backend["FastAPI Backend (Python 3.12 non-root / Uvicorn)"]
        API["REST API Routers (/api/health, /auth, /companies, /financial-years, /statements, /scenarios)"]
        Sec["JWT Security (PyJWT HS256 + bcrypt + get_current_user)"]
        Services["Service & Validation Layer (Pydantic v2 + Decimal Calculator)"]
        ORM["SQLAlchemy 2.0 ORM (Numeric 18,4 Nullable Columns)"]
    end

    subgraph Data["Persistence Layer"]
        PG["PostgreSQL 16 (finsight_db, Docker port 5433 -> 5432)"]
        Alembic["Alembic Migrations (0001 -> 0002)"]
    end

    Browser --> UI
    UI --> AuthCtx
    UI --> Repo
    UI --> CalcEngines
    UI -->|"Dynamic import on export"| PDF
    CalcEngines --> TS
    CalcEngines --> Ratios
    CalcEngines --> Risk
    CalcEngines --> Bench

    Repo -->|"Logged Out"| LocalDemo
    Repo -->|"Authenticated (HTTPS/HTTP + Bearer JWT)"| API

    API --> Sec
    API --> Services
    Services --> ORM
    ORM --> PG
    Alembic -.->|"Explicit schema upgrade"| PG
```

## Key Architectural Principles

- **Dual persistence modes without mixing data:** Logged-out users run entirely in browser `localStorage` with zero backend requests. Authenticated users read and write strictly through FastAPI and PostgreSQL, never falling back silently to demo data on API failure.
- **Per-user ownership isolation:** Every protected resource derives identity strictly from the verified JWT `sub` claim (`type="access"`), never from client-supplied user IDs. Cross-user lookups return `404`.
- **Exact decimal persistence:** Backend monetary columns use PostgreSQL `Numeric(18, 4)` and Pydantic `Decimal`, with frontend `BigInt` string arithmetic in `src/services/statementMapper.js`. Missing values remain SQL `NULL` rather than being silently coerced to `0`.
- **On-demand client performance:** Route-level `React.lazy()` code splitting separates all 9 secondary pages, and `pdfGenerator.js` (`jsPDF` + `jsPDF-AutoTable`) loads dynamically only when generating or downloading a PDF.
- **Production container topology:** `docker-compose.yml` wires unprivileged Nginx (`frontend:8080`) proxying `/api/*` via Docker DNS (`127.0.0.11`) to non-root FastAPI (`backend:8000`) connected to PostgreSQL 16 (`postgres:5432`, host-mapped to `5433`).
