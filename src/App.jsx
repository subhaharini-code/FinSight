import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { COMPANIES } from './data/mockData.js';
import { AppShell } from './components/layout/AppShell.jsx';
import { PageTransition } from './components/common/MotionPrimitives.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { CompaniesPage } from './pages/CompaniesPage.jsx';
import { FinancialStatementsPage } from './pages/FinancialStatementsPage.jsx';
import { RatioAnalysisPage } from './pages/RatioAnalysisPage.jsx';
import { RiskAnalysisPage } from './pages/RiskAnalysisPage.jsx';
import { BenchmarkingPage } from './pages/BenchmarkingPage.jsx';
import { ScenarioSimulatorPage } from './pages/ScenarioSimulatorPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

const PAGE_META = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'Corporate Financial Analysis & Credit Risk Intelligence',
  },
  companies: {
    title: 'Companies',
    subtitle: 'Coverage universe & demo portfolio selector',
  },
  'financial-statements': {
    title: 'Financial Statements',
    subtitle: 'Comparative income statement, balance sheet & cash flows',
  },
  'ratio-analysis': {
    title: 'Ratio Analysis',
    subtitle: 'Liquidity, solvency, profitability & efficiency metrics',
  },
  'risk-analysis': {
    title: 'Risk Analysis',
    subtitle: 'Composite credit health, Altman Z-Score & risk drivers',
  },
  benchmarking: {
    title: 'Benchmarking',
    subtitle: 'Peer set positioning versus sector median',
  },
  'scenario-simulator': {
    title: 'Scenario Simulator',
    subtitle: 'Interactive macro & rate sensitivity sandbox',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Credit memos, underwriting packs & export previews',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Workspace display & notification preferences',
  },
};

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [selectedCompanyId, setSelectedCompanyId] = useState(COMPANIES[0].id);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedCompany = useMemo(
    () => COMPANIES.find((c) => c.id === selectedCompanyId) || COMPANIES[0],
    [selectedCompanyId]
  );

  const meta = PAGE_META[activePage] || PAGE_META.overview;

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
          />
        );
      case 'companies':
        return (
          <CompaniesPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
          />
        );
      case 'financial-statements':
        return (
          <FinancialStatementsPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'ratio-analysis':
        return (
          <RatioAnalysisPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'risk-analysis':
        return (
          <RiskAnalysisPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'benchmarking':
        return <BenchmarkingPage selectedCompany={selectedCompany} />;
      case 'scenario-simulator':
        return (
          <ScenarioSimulatorPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return (
          <OverviewPage
            companies={COMPANIES}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      companies={COMPANIES}
      onSelectCompany={setSelectedCompanyId}
    >
      <AnimatePresence mode="wait">
        <PageTransition pageKey={activePage}>{renderPage()}</PageTransition>
      </AnimatePresence>
    </AppShell>
  );
}

