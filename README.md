# FinSight — Corporate Financial Analysis & Credit Risk Intelligence Platform

> **Phase 1 Frontend Portfolio Project** · Built for Corporate Banking & FinTech placement demonstration.

FinSight is a refined, light-themed fintech web application crafted with warm ivory, cream, beige, burnt orange, copper, and coffee-brown accents. It transforms executive corporate financial analysis and credit risk diagnostics into a smooth, interactive, motion-driven interface.

![Theme](https://img.shields.io/badge/Theme-Warm%20Ivory%20%26%20Copper%20Light-C2632F?style=flat-square)
![React](https://img.shields.io/badge/React-18-2B1B12?style=flat-square)
![Vite](https://img.shields.io/badge/Vite-6-B85D2E?style=flat-square)
![Tailwind](https://img.shields.io/badge/Tailwind%20CSS-3-883C19?style=flat-square)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-11-D8824B?style=flat-square)

---

## ✨ Phase 1 Highlights

- **Executive Overview Dashboard**
  - Welcome greeting & interactive **Company Selector** (switching entities updates KPIs, charts, credit ratings, and ratios live).
  - Four animated KPI cards with sparklines & counters — default entity (*Aurum Precision Industries Ltd.*):
    - **Total Revenue:** `₹248.6 Cr`
    - **Net Profit:** `₹36.2 Cr`
    - **Current Ratio:** `1.85x`
    - **Debt-to-Equity:** `0.62x`
  - **Interactive Revenue & Net Profit Chart** (`Recharts`) with smooth copper/espresso curves, timeframe toggles (`12M` / `6M` / `4Q`), series spotlighting, and custom tooltips.
  - **Financial Health Panel** featuring a sculpted copper credit-rating card, animated radial health score gauge, Altman Z-Score, estimated PD, and breakdown progress bars.
  - **Recent Activity Feed** with filter pills (`All`, `Ratings`, `Alerts`, `Reports`) and animated row transitions.
- **Complete 9-Route Navigation**
  - `Overview`, `Companies`, `Financial Statements`, `Ratio Analysis`, `Risk Analysis`, `Benchmarking`, `Scenario Simulator`, `Reports`, and `Settings`.
- **Premium Motion Design (`Framer Motion`)**
  - Smooth page transitions (`AnimatePresence`), staggered card entrances, shared `layoutId` active indicators for sidebar/tabs, animated KPI counters, radial SVG gauge fills, scroll-triggered reveals, hover elevations, and reduced-motion accessibility support.
- **Responsive Design**
  - Desktop fixed sidebar + mobile/tablet slide-over navigation drawer.

---

## 🛠 Tech Stack

- **React.js + Vite** (JavaScript JSX)
- **Tailwind CSS** (Custom warm ivory/copper/espresso design tokens)
- **Recharts** (Interactive area charts, sparklines, peer bar charts)
- **Lucide React** (Crisp financial iconography)
- **Framer Motion** (Fluid micro-interactions and page choreography)

---

## 📁 Project Structure

```text
FinSight/
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
├── .gitignore
├── README.md
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx
    ├── data/
    │   └── mockData.js
    ├── components/
    │   ├── common/
    │   │   ├── AnimatedCounter.jsx
    │   │   ├── CompanySelector.jsx
    │   │   ├── DemoDataBadge.jsx
    │   │   ├── FinSightLogo.jsx
    │   │   └── MotionPrimitives.jsx
    │   ├── dashboard/
    │   │   ├── FinancialHealthPanel.jsx
    │   │   ├── KpiCard.jsx
    │   │   ├── RecentActivityCard.jsx
    │   │   └── RevenueProfitChart.jsx
    │   └── layout/
    │       ├── AppShell.jsx
    │       ├── Sidebar.jsx
    │       └── Topbar.jsx
    └── pages/
        ├── OverviewPage.jsx
        ├── CompaniesPage.jsx
        ├── FinancialStatementsPage.jsx
        ├── RatioAnalysisPage.jsx
        ├── RiskAnalysisPage.jsx
        ├── BenchmarkingPage.jsx
        ├── ScenarioSimulatorPage.jsx
        ├── ReportsPage.jsx
        └── SettingsPage.jsx
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Build for production
npm run build
```

---

## ⚠️ Illustrative Demo Data Notice

All companies, financial statements, ratios, credit ratings, risk scores, and activity logs in Phase 1 are **synthetic, illustrative demo data** created solely for frontend portfolio presentation. No backend, database, or live market API is connected yet.

