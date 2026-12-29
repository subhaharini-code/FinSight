import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { AppShell } from './components/layout/AppShell.jsx';
import { PageTransition } from './components/common/MotionPrimitives.jsx';
import { ConfirmDialog } from './components/common/ConfirmDialog.jsx';
import { Toast } from './components/common/Toast.jsx';
import { CompanyFormModal } from './components/companies/CompanyFormModal.jsx';
import { FinancialYearFormModal } from './components/companies/FinancialYearFormModal.jsx';
import { CsvImportModal } from './components/companies/CsvImportModal.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { CompaniesPage } from './pages/CompaniesPage.jsx';
import { CompanyProfilePage } from './pages/CompanyProfilePage.jsx';
import { FinancialStatementsPage } from './pages/FinancialStatementsPage.jsx';
import { RatioAnalysisPage } from './pages/RatioAnalysisPage.jsx';
import { RiskAnalysisPage } from './pages/RiskAnalysisPage.jsx';
import { BenchmarkingPage } from './pages/BenchmarkingPage.jsx';
import { ScenarioSimulatorPage } from './pages/ScenarioSimulatorPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import {
  applyCompanyUpdate,
  createCompanyRecord,
  deleteFinancialYearRecord,
  importValidCsvRows,
  loadCompanies,
  loadSelectedCompanyId,
  removeCompany,
  resetToDemoSeed,
  saveCompanies,
  saveSelectedCompanyId,
  upsertFinancialYearRecord,
  upsertThreeStatementRecord,
} from './services/companyRepository.js';
import { hydrateCompany } from './services/financialHydrator.js';

const PAGE_META = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'Corporate Financial Analysis & Credit Risk Intelligence',
  },
  companies: {
    title: 'Companies',
    subtitle: 'Manage corporate entities, financial data & CSV imports',
  },
  'company-profile': {
    title: 'Company Profile',
    subtitle: 'Corporate overview & multi-year financial record management',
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
    subtitle: 'Dynamic peer set positioning versus portfolio median',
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
    subtitle: 'Workspace display, localStorage & notification preferences',
  },
};

export default function App() {
  const [rawCompanies, setRawCompanies] = useState(() => loadCompanies());
  const [selectedCompanyId, setSelectedCompanyId] = useState(() => {
    const initialList = loadCompanies();
    const storedId = loadSelectedCompanyId(initialList[0]?.id || null);
    return initialList.some((c) => c.id === storedId) ? storedId : initialList[0]?.id || null;
  });
  const [profileCompanyId, setProfileCompanyId] = useState(null);
  const [activePage, setActivePage] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & feedback states
  const [companyModal, setCompanyModal] = useState({ open: false, company: null });
  const [fyModal, setFyModal] = useState({ open: false, company: null, record: null });
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Delete',
    onConfirm: null,
  });
  const [toast, setToast] = useState(null);

  // Hydrate all companies into rich dashboard read-models
  const companies = useMemo(() => rawCompanies.map(hydrateCompany), [rawCompanies]);

  const selectedCompany = useMemo(() => {
    if (companies.length === 0) return null;
    return companies.find((c) => c.id === selectedCompanyId) || companies[0];
  }, [companies, selectedCompanyId]);

  const profileCompany = useMemo(() => {
    if (!profileCompanyId) return selectedCompany;
    return companies.find((c) => c.id === profileCompanyId) || null;
  }, [companies, profileCompanyId, selectedCompany]);

  // Persist companies and selected ID to localStorage whenever they change
  useEffect(() => {
    saveCompanies(rawCompanies);
  }, [rawCompanies]);

  useEffect(() => {
    saveSelectedCompanyId(selectedCompany?.id || null);
  }, [selectedCompany]);

  const showToast = (message, title = 'Updated', type = 'success') => {
    const id = Date.now() + Math.random();
    setToast({ id, title, message, type });
    window.clearTimeout(window.__finsightToastTimer);
    window.__finsightToastTimer = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  };

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewProfile = (companyId) => {
    setProfileCompanyId(companyId);
    setSelectedCompanyId(companyId);
    handleNavigate('company-profile');
  };

  // CRUD: Companies
  const handleSaveCompany = (formValues) => {
    if (companyModal.company) {
      setRawCompanies((prev) => applyCompanyUpdate(prev, companyModal.company.id, formValues));
      showToast(`"${formValues.name}" profile updated.`, 'Company Updated');
    } else {
      const created = createCompanyRecord(formValues);
      setRawCompanies((prev) => [...prev, created]);
      setSelectedCompanyId(created.id);
      setProfileCompanyId(created.id);
      showToast(
        `"${created.name}" added to your workspace. Add its first financial year to generate KPIs.`,
        'Company Created'
      );
      if (activePage === 'companies') {
        handleNavigate('company-profile');
      }
    }
  };

  const requestDeleteCompany = (company) => {
    setConfirmState({
      open: true,
      title: `Delete ${company.shortName}?`,
      message: `This will permanently remove "${company.name}" and all ${(company.financialYears || []).length} financial year record(s) from your local FinSight workspace.`,
      confirmLabel: 'Delete Company',
      onConfirm: () => {
        setRawCompanies((prev) => {
          const next = removeCompany(prev, company.id);
          if (selectedCompanyId === company.id) {
            setSelectedCompanyId(next[0]?.id || null);
          }
          if (profileCompanyId === company.id) {
            setProfileCompanyId(next[0]?.id || null);
            if (activePage === 'company-profile') setActivePage('companies');
          }
          return next;
        });
        showToast(`"${company.name}" was deleted.`, 'Company Deleted', 'info');
      },
    });
  };

  // CRUD: Financial Years
  const handleSaveFinancialYear = (values, originalYear) => {
    if (!fyModal.company) return;
    setRawCompanies((prev) =>
      upsertFinancialYearRecord(prev, fyModal.company.id, values, originalYear)
    );
    showToast(
      originalYear
        ? `Updated ${values.year} financial data for ${fyModal.company.shortName}.`
        : `Added ${values.year} financial data for ${fyModal.company.shortName}.`,
      originalYear ? 'Financial Year Updated' : 'Financial Year Added'
    );
  };

  // CRUD: Phase 3 Full Three Financial Statements
  const handleSaveThreeStatement = (companyId, formState, originalYear) => {
    setRawCompanies((prev) =>
      upsertThreeStatementRecord(prev, companyId, formState, originalYear)
    );
    const targetName =
      rawCompanies.find((c) => c.id === companyId)?.shortName || 'company';
    showToast(
      originalYear
        ? `Updated Three Statements (${formState.year}) for ${targetName}.`
        : `Added Three Statements (${formState.year}) for ${targetName}.`,
      'Statements Saved'
    );
  };

  const requestDeleteFinancialYear = (company, fy) => {
    setConfirmState({
      open: true,
      title: `Delete ${fy.year}?`,
      message: `Remove the ${fy.year} financial record from "${company.name}"? Dashboard KPIs and statements will automatically recalculate.`,
      confirmLabel: 'Delete Record',
      onConfirm: () => {
        setRawCompanies((prev) => deleteFinancialYearRecord(prev, company.id, fy.year));
        showToast(`Removed ${fy.year} from ${company.shortName}.`, 'Record Deleted', 'info');
      },
    });
  };

  // CSV Import
  const handleImportCsvRows = (validRows) => {
    const { nextCompanies, importedCount, createdCompanies } = importValidCsvRows(
      rawCompanies,
      validRows
    );
    setRawCompanies(nextCompanies);
    if (!selectedCompanyId && nextCompanies[0]) {
      setSelectedCompanyId(nextCompanies[0].id);
    }
    showToast(
      `Imported ${importedCount} financial year record(s)${
        createdCompanies > 0 ? ` and created ${createdCompanies} new company profile(s)` : ''
      }.`,
      'CSV Import Complete'
    );
  };

  // Reset Sample Data
  const handleResetDemoData = () => {
    setConfirmState({
      open: true,
      title: 'Restore Sample Demo Data?',
      message:
        'This replaces your localStorage companies with the original 4 illustrative FinSight demo companies.',
      confirmLabel: 'Restore Samples',
      onConfirm: () => {
        const seeded = resetToDemoSeed();
        setRawCompanies(seeded);
        setSelectedCompanyId(seeded[0]?.id || null);
        setProfileCompanyId(seeded[0]?.id || null);
        showToast('Illustrative sample portfolio restored.', 'Workspace Reset', 'info');
      },
    });
  };

  const meta =
    activePage === 'company-profile' && profileCompany
      ? {
          title: profileCompany.shortName,
          subtitle: `${profileCompany.industry} · Company Profile & Financial Years`,
        }
      : PAGE_META[activePage] || PAGE_META.overview;

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
            onAddCompany={() => setCompanyModal({ open: true, company: null })}
            onAddFinancialYear={(company) => setFyModal({ open: true, company, record: null })}
            onViewProfile={handleViewProfile}
          />
        );
      case 'companies':
        return (
          <CompaniesPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
            onViewProfile={handleViewProfile}
            onAddCompany={() => setCompanyModal({ open: true, company: null })}
            onEditCompany={(company) => setCompanyModal({ open: true, company })}
            onDeleteCompany={requestDeleteCompany}
            onOpenCsvImport={() => setCsvModalOpen(true)}
            onResetDemo={handleResetDemoData}
          />
        );
      case 'company-profile':
        return (
          <CompanyProfilePage
            company={profileCompany}
            onBack={() => handleNavigate('companies')}
            onOpenDashboard={(id) => {
              setSelectedCompanyId(id);
              handleNavigate('overview');
            }}
            onEditCompany={(company) => setCompanyModal({ open: true, company })}
            onDeleteCompany={requestDeleteCompany}
            onAddFinancialYear={(company) => setFyModal({ open: true, company, record: null })}
            onEditFinancialYear={(company, record) =>
              setFyModal({ open: true, company, record })
            }
            onDeleteFinancialYear={requestDeleteFinancialYear}
            onOpenCsvImport={() => setCsvModalOpen(true)}
          />
        );
      case 'financial-statements':
        return (
          <FinancialStatementsPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onSaveThreeStatement={handleSaveThreeStatement}
          />
        );
      case 'ratio-analysis':
        return (
          <RatioAnalysisPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'risk-analysis':
        return (
          <RiskAnalysisPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'benchmarking':
        return (
          <BenchmarkingPage companies={companies} selectedCompany={selectedCompany} />
        );
      case 'scenario-simulator':
        return (
          <ScenarioSimulatorPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'reports':
        return (
          <ReportsPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
          />
        );
      case 'settings':
        return <SettingsPage onResetDemo={handleResetDemoData} />;
      default:
        return (
          <OverviewPage
            companies={companies}
            selectedCompany={selectedCompany}
            onSelectCompany={setSelectedCompanyId}
            onNavigate={handleNavigate}
            onAddCompany={() => setCompanyModal({ open: true, company: null })}
            onAddFinancialYear={(company) => setFyModal({ open: true, company, record: null })}
            onViewProfile={handleViewProfile}
          />
        );
    }
  };

  return (
    <AppShell
      activePage={activePage === 'company-profile' ? 'companies' : activePage}
      onNavigate={handleNavigate}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      companies={companies}
      onSelectCompany={setSelectedCompanyId}
    >
      <AnimatePresence mode="wait">
        <PageTransition pageKey={`${activePage}-${activePage === 'company-profile' ? profileCompanyId : ''}`}>
          {renderPage()}
        </PageTransition>
      </AnimatePresence>

      {/* Modals */}
      <CompanyFormModal
        open={companyModal.open}
        onClose={() => setCompanyModal({ open: false, company: null })}
        initialCompany={companyModal.company}
        onSubmit={handleSaveCompany}
      />

      <FinancialYearFormModal
        open={fyModal.open}
        onClose={() => setFyModal({ open: false, company: null, record: null })}
        companyName={fyModal.company?.name || ''}
        existingYears={fyModal.company?.financialYears || []}
        initialRecord={fyModal.record}
        onSubmit={handleSaveFinancialYear}
      />

      <CsvImportModal
        open={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        existingCompanies={rawCompanies}
        onImportRows={handleImportCsvRows}
      />

      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
