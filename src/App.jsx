import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from './hooks/useAuth.js';
import { AppShell } from './components/layout/AppShell.jsx';
import { PageTransition } from './components/common/MotionPrimitives.jsx';
import { ConfirmDialog } from './components/common/ConfirmDialog.jsx';
import { Toast } from './components/common/Toast.jsx';
import { CompanyFormModal } from './components/companies/CompanyFormModal.jsx';
import { FinancialYearFormModal } from './components/companies/FinancialYearFormModal.jsx';
import { BackendFinancialYearModal } from './components/companies/BackendFinancialYearModal.jsx';
import { LegacyFyMigrationModal } from './components/companies/LegacyFyMigrationModal.jsx';
import { CsvImportModal } from './components/companies/CsvImportModal.jsx';
import { LegacyMigrationModal } from './components/companies/LegacyMigrationModal.jsx';
import { AuthModal } from './components/auth/AuthModal.jsx';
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
  createCompanyRepository,
  deleteFinancialYearRecord,
  importValidCsvRows,
  loadCompanies,
  loadSelectedCompanyId,
  readLegacyLocalCompanies,
  removeCompany,
  resetToDemoSeed,
  saveCompanies,
  saveSelectedCompanyId,
  upsertFinancialYearRecord,
  upsertThreeStatementRecord,
} from './services/companyRepository.js';
import {
  buildMigrationPlan,
  loadMigrationProgress,
  migrateLegacyCompanies,
} from './services/companyMigration.js';
import {
  buildFyMigrationPlan,
  findLegacyCompanyForBackend,
  loadFyMigrationProgress,
  migrateLegacyFinancialYears,
} from './services/financialYearMigration.js';
import { createFinancialYearRepository } from './services/financialYearRepository.js';
import { financialYearApi } from './services/financialYearApi.js';
import { companyApi } from './services/companyApi.js';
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
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const persistenceMode = isAuthenticated && user?.id !== undefined ? 'authenticated' : 'demo';

  // Strictly isolated state pools so demo data and different users' backend data NEVER mix
  const [demoRawCompanies, setDemoRawCompanies] = useState(() => loadCompanies());
  const [demoSelectedId, setDemoSelectedId] = useState(() => {
    const initialList = loadCompanies();
    const storedId = loadSelectedCompanyId(initialList[0]?.id || null);
    return initialList.some((c) => c.id === storedId) ? storedId : initialList[0]?.id || null;
  });

  const [authCompanies, setAuthCompanies] = useState([]);
  const [authSelectedId, setAuthSelectedId] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authMutating, setAuthMutating] = useState(false);
  const activeUserIdRef = useRef(null);

  // Explicit legacy localStorage migration state (read-only snapshot; NEVER auto-migrates)
  const [migrationModalOpen, setMigrationModalOpen] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState(() => loadMigrationProgress(null));
  const [isMigrating, setIsMigrating] = useState(false);
  const [lastMigrationResult, setLastMigrationResult] = useState(null);

  // Authenticated PostgreSQL Financial Year state (strictly isolated per user & company)
  const [authFyByCompany, setAuthFyByCompany] = useState({});
  const [authFyLoading, setAuthFyLoading] = useState(false);
  const [authFyError, setAuthFyError] = useState(null);
  const [authFyMutating, setAuthFyMutating] = useState(false);
  const [fyMigrationModalOpen, setFyMigrationModalOpen] = useState(false);
  const [fyMigrationProgress, setFyMigrationProgress] = useState(() => loadFyMigrationProgress(null));
  const [isMigratingFy, setIsMigratingFy] = useState(false);
  const [lastFyMigrationResult, setLastFyMigrationResult] = useState(null);

  const authRepository = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return createCompanyRepository({
      mode: 'authenticated',
      api: companyApi,
      userId: user.id,
    });
  }, [persistenceMode, user?.id]);

  const authFyRepository = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return createFinancialYearRepository({
      mode: 'authenticated',
      api: financialYearApi,
      userId: user.id,
    });
  }, [persistenceMode, user?.id]);

  const rawCompanies = persistenceMode === 'authenticated' ? authCompanies : demoRawCompanies;
  const selectedCompanyId = persistenceMode === 'authenticated' ? authSelectedId : demoSelectedId;
  const setSelectedCompanyId = persistenceMode === 'authenticated' ? setAuthSelectedId : setDemoSelectedId;

  const [profileCompanyId, setProfileCompanyId] = useState(null);
  const [activePage, setActivePage] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & feedback states
  const [companyModal, setCompanyModal] = useState({ open: false, company: null });
  const [fyModal, setFyModal] = useState({ open: false, company: null, record: null });
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [authModal, setAuthModal] = useState({ open: false, initialMode: 'login' });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Delete',
    onConfirm: null,
  });
  const [toast, setToast] = useState(null);

  const loadAuthenticatedCompanies = useCallback(
    async ({ signal } = {}) => {
      if (!authRepository) return;
      const expectedUserId = authRepository.userId;
      setAuthLoading(true);
      setAuthError(null);
      try {
        const list = await authRepository.loadAll({ signal });
        // Discard stale response if user logged out or switched accounts mid-flight
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthCompanies(list);
        const storedId = authRepository.loadSelectedId();
        const nextId = list.some((c) => c.id === storedId) ? storedId : list[0]?.id || null;
        setAuthSelectedId(nextId);
        setProfileCompanyId((curr) => (list.some((c) => c.id === curr) ? curr : nextId));
      } catch (err) {
        if (err?.isAborted) return;
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthCompanies([]);
        setAuthError(err?.message || 'Unable to load companies from the backend.');
      } finally {
        if (activeUserIdRef.current === expectedUserId) {
          setAuthLoading(false);
        }
      }
    },
    [authRepository]
  );

  // Immediately clear previous user's data on logout or user switch, then load fresh backend list
  useEffect(() => {
    if (persistenceMode !== 'authenticated' || !authRepository) {
      activeUserIdRef.current = null;
      setAuthCompanies([]);
      setAuthSelectedId(null);
      setAuthError(null);
      setAuthLoading(false);
      setMigrationModalOpen(false);
      setLastMigrationResult(null);
      setMigrationProgress(loadMigrationProgress(null));
      setAuthFyByCompany({});
      setAuthFyError(null);
      setAuthFyLoading(false);
      setFyMigrationModalOpen(false);
      setLastFyMigrationResult(null);
      setFyMigrationProgress(loadFyMigrationProgress(null));
      return undefined;
    }

    activeUserIdRef.current = authRepository.userId;
    setAuthCompanies([]);
    setAuthSelectedId(null);
    setProfileCompanyId(null);
    setLastMigrationResult(null);
    setMigrationProgress(loadMigrationProgress(authRepository.userId));
    setAuthFyByCompany({});
    setAuthFyError(null);
    setFyMigrationModalOpen(false);
    setLastFyMigrationResult(null);
    setFyMigrationProgress(loadFyMigrationProgress(authRepository.userId));

    const controller = new AbortController();
    loadAuthenticatedCompanies({ signal: controller.signal });
    return () => controller.abort();
  }, [persistenceMode, authRepository, loadAuthenticatedCompanies]);

  // Read-only legacy localStorage companies snapshot for explicit migration review
  const legacyCompanies = useMemo(() => {
    if (persistenceMode !== 'authenticated') return [];
    return readLegacyLocalCompanies();
  }, [persistenceMode, demoRawCompanies]);

  const migrationPlan = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return buildMigrationPlan({
      legacyCompanies,
      backendCompanies: authCompanies,
      progress: migrationProgress,
    });
  }, [persistenceMode, legacyCompanies, authCompanies, migrationProgress]);

  // Fetch PostgreSQL financial years for the active profile company when authenticated
  const loadFinancialYearsForCompany = useCallback(
    async (company, { signal } = {}) => {
      if (persistenceMode !== 'authenticated' || !authFyRepository || !company) return;
      const expectedUserId = authFyRepository.userId;
      const backendCompanyId = company.backendId ?? company.id;
      const key = String(company.id);

      setAuthFyLoading(true);
      setAuthFyError(null);
      try {
        const list = await authFyRepository.listByCompany(backendCompanyId, { signal });
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthFyByCompany((prev) => ({ ...prev, [key]: list }));
      } catch (err) {
        if (err?.isAborted) return;
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthFyError(err?.message || 'Unable to load financial years from PostgreSQL.');
      } finally {
        if (activeUserIdRef.current === expectedUserId) {
          setAuthFyLoading(false);
        }
      }
    },
    [persistenceMode, authFyRepository]
  );

  useEffect(() => {
    if (persistenceMode !== 'authenticated' || !profileCompany || activePage !== 'company-profile') {
      return undefined;
    }
    const controller = new AbortController();
    loadFinancialYearsForCompany(profileCompany, { signal: controller.signal });
    return () => controller.abort();
  }, [persistenceMode, activePage, profileCompany?.id, loadFinancialYearsForCompany]);

  const activeBackendFinancialYears = useMemo(() => {
    if (persistenceMode !== 'authenticated' || !profileCompany) return [];
    return authFyByCompany[String(profileCompany.id)] || [];
  }, [persistenceMode, profileCompany, authFyByCompany]);

  const fyMigrationPlan = useMemo(() => {
    if (persistenceMode !== 'authenticated' || !profileCompany) return null;
    const legacyMatch = findLegacyCompanyForBackend(
      profileCompany,
      legacyCompanies,
      migrationProgress.mapping
    );
    return buildFyMigrationPlan({
      backendCompany: profileCompany,
      legacyCompany: legacyMatch,
      backendYears: activeBackendFinancialYears,
      progress: fyMigrationProgress,
    });
  }, [
    persistenceMode,
    profileCompany,
    legacyCompanies,
    migrationProgress.mapping,
    activeBackendFinancialYears,
    fyMigrationProgress,
  ]);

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

  // Persist demo companies only when in demo mode (NEVER writes legacy localStorage while authenticated!)
  useEffect(() => {
    if (persistenceMode === 'demo') {
      saveCompanies(demoRawCompanies);
    }
  }, [persistenceMode, demoRawCompanies]);

  useEffect(() => {
    if (persistenceMode === 'authenticated' && authRepository) {
      authRepository.saveSelectedId(authSelectedId);
    } else if (persistenceMode === 'demo') {
      saveSelectedCompanyId(demoSelectedId);
    }
  }, [persistenceMode, authRepository, authSelectedId, demoSelectedId]);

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

  // CRUD: Companies (supports both PostgreSQL authenticated mode and offline demo mode)
  const handleSaveCompany = async (formValues) => {
    if (persistenceMode === 'authenticated' && authRepository) {
      if (authMutating) return;
      setAuthMutating(true);
      try {
        if (companyModal.company) {
          const targetId = companyModal.company.backendId ?? companyModal.company.id;
          const updated = await authRepository.update(targetId, formValues);
          setAuthCompanies((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          showToast(`"${updated.name}" profile updated in PostgreSQL.`, 'Company Updated');
        } else {
          const created = await authRepository.create(formValues);
          setAuthCompanies((prev) => [created, ...prev]);
          setAuthSelectedId(created.id);
          setProfileCompanyId(created.id);
          showToast(`"${created.name}" saved to your PostgreSQL account.`, 'Company Created');
          if (activePage === 'companies') {
            handleNavigate('company-profile');
          }
        }
      } catch (err) {
        showToast(err?.message || 'Could not save company to server.', 'Save Failed', 'error');
        throw err; // Keep modal open so user preserves input & sees inline error
      } finally {
        setAuthMutating(false);
      }
      return;
    }

    if (companyModal.company) {
      setDemoRawCompanies((prev) => applyCompanyUpdate(prev, companyModal.company.id, formValues));
      showToast(`"${formValues.name}" profile updated.`, 'Company Updated');
    } else {
      const created = createCompanyRecord(formValues);
      setDemoRawCompanies((prev) => [...prev, created]);
      setDemoSelectedId(created.id);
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
      message:
        persistenceMode === 'authenticated'
          ? `This will permanently remove "${company.name}" from your PostgreSQL account and cascade delete its linked records.`
          : `This will permanently remove "${company.name}" and all ${(company.financialYears || []).length} financial year record(s) from your local FinSight workspace.`,
      confirmLabel: 'Delete Company',
      onConfirm: async () => {
        if (persistenceMode === 'authenticated' && authRepository) {
          if (authMutating) return;
          setAuthMutating(true);
          try {
            const targetId = company.backendId ?? company.id;
            await authRepository.remove(targetId);
            setAuthFyByCompany((prev) => {
              const next = { ...prev };
              delete next[String(company.id)];
              return next;
            });
            setAuthCompanies((prev) => {
              const next = prev.filter((c) => c.id !== company.id);
              if (authSelectedId === company.id) {
                setAuthSelectedId(next[0]?.id || null);
              }
              if (profileCompanyId === company.id) {
                setProfileCompanyId(next[0]?.id || null);
                if (activePage === 'company-profile') setActivePage('companies');
              }
              return next;
            });
            showToast(`"${company.name}" was deleted from PostgreSQL.`, 'Company Deleted', 'info');
          } catch (err) {
            showToast(err?.message || 'Failed to delete company.', 'Delete Failed', 'error');
          } finally {
            setAuthMutating(false);
          }
          return;
        }

        setDemoRawCompanies((prev) => {
          const next = removeCompany(prev, company.id);
          if (demoSelectedId === company.id) {
            setDemoSelectedId(next[0]?.id || null);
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

  // Explicit Legacy localStorage -> PostgreSQL migration (never silent, never deletes local data)
  const handleConfirmMigration = async (selectedLegacyIds) => {
    if (persistenceMode !== 'authenticated' || !user?.id || isMigrating) return;
    setIsMigrating(true);
    try {
      const result = await migrateLegacyCompanies({
        userId: user.id,
        selectedLegacyIds,
        legacyCompanies,
        backendCompanies: authCompanies,
        companyApi,
      });
      setMigrationProgress(result.progress);
      setLastMigrationResult(result);
      if (result.createdModels.length > 0) {
        setAuthCompanies((prev) => [...result.createdModels, ...prev]);
        setAuthSelectedId((curr) => curr || result.createdModels[0].id);
      }
      if (result.failed.length === 0) {
        showToast(
          `Migrated ${result.migrated.length} company profile(s)${
            result.skipped.length > 0 ? `, skipped ${result.skipped.length} existing` : ''
          }. Original localStorage data preserved.`,
          'Migration Complete'
        );
      } else {
        showToast(
          `${result.migrated.length} migrated, ${result.failed.length} failed. Retry safely anytime.`,
          'Partial Migration',
          'error'
        );
      }
    } finally {
      setIsMigrating(false);
    }
  };

  // CRUD: Authenticated PostgreSQL Financial Years (metadata only — never creates statements)
  const handleSaveBackendFinancialYear = async (values, initialRecord) => {
    if (persistenceMode !== 'authenticated' || !authFyRepository || !fyModal.company) return;
    if (authFyMutating) return;
    const company = fyModal.company;
    const backendCompanyId = company.backendId ?? company.id;
    const key = String(company.id);

    setAuthFyMutating(true);
    try {
      if (initialRecord) {
        const fyId = initialRecord.backendId ?? initialRecord.id;
        const updated = await authFyRepository.update(backendCompanyId, fyId, values);
        setAuthFyByCompany((prev) => {
          const curr = prev[key] || [];
          const next = curr
            .map((row) => (String(row.id) === String(updated.id) ? updated : row))
            .sort((a, b) => String(a.fiscalYear).localeCompare(String(b.fiscalYear)));
          return { ...prev, [key]: next };
        });
        showToast(
          `Updated ${updated.fiscalYear} for ${company.shortName} in PostgreSQL.`,
          'Financial Year Updated'
        );
      } else {
        const created = await authFyRepository.create(backendCompanyId, values);
        setAuthFyByCompany((prev) => {
          const next = [...(prev[key] || []), created].sort((a, b) =>
            String(a.fiscalYear).localeCompare(String(b.fiscalYear))
          );
          return { ...prev, [key]: next };
        });
        showToast(
          `Added ${created.fiscalYear} to ${company.shortName} in PostgreSQL.`,
          'Financial Year Added'
        );
      }
    } catch (err) {
      showToast(err?.message || 'Unable to save financial year.', 'Save Failed', 'error');
      throw err;
    } finally {
      setAuthFyMutating(false);
    }
  };

  // Explicit Legacy localStorage -> PostgreSQL Financial Year Metadata migration
  const handleConfirmFyMigration = async (selectedMapKeys) => {
    if (
      persistenceMode !== 'authenticated' ||
      !user?.id ||
      !profileCompany ||
      !fyMigrationPlan ||
      isMigratingFy
    ) {
      return;
    }
    const backendCompanyId = profileCompany.backendId ?? profileCompany.id;
    const key = String(profileCompany.id);
    setIsMigratingFy(true);
    try {
      const result = await migrateLegacyFinancialYears({
        userId: user.id,
        backendCompanyId,
        selectedMapKeys,
        planItems: fyMigrationPlan.items,
        backendYears: activeBackendFinancialYears,
        financialYearApi,
      });
      setFyMigrationProgress(result.progress);
      setLastFyMigrationResult(result);
      if (result.createdModels.length > 0) {
        setAuthFyByCompany((prev) => {
          const next = [...(prev[key] || []), ...result.createdModels].sort((a, b) =>
            String(a.fiscalYear).localeCompare(String(b.fiscalYear))
          );
          return { ...prev, [key]: next };
        });
      }
      if (result.failed.length === 0) {
        showToast(
          `Imported ${result.migrated.length} financial year(s)${
            result.skipped.length > 0 ? `, skipped ${result.skipped.length}` : ''
          }. Original localStorage data preserved.`,
          'Financial Years Imported'
        );
      } else {
        showToast(
          `${result.migrated.length} imported, ${result.failed.length} failed. Retry safely anytime.`,
          'Partial Import',
          'error'
        );
      }
    } finally {
      setIsMigratingFy(false);
    }
  };

  // CRUD: Financial Years (offline demo mode)
  const handleSaveFinancialYear = (values, originalYear) => {
    if (!fyModal.company) return;
    if (persistenceMode === 'authenticated') return;
    setDemoRawCompanies((prev) =>
      upsertFinancialYearRecord(prev, fyModal.company.id, values, originalYear)
    );
    showToast(
      originalYear
        ? `Updated ${values.year} financial data for ${fyModal.company.shortName}.`
        : `Added ${values.year} financial data for ${fyModal.company.shortName}.`,
      originalYear ? 'Financial Year Updated' : 'Financial Year Added'
    );
  };

  // CRUD: Phase 3 Full Three Financial Statements (offline demo mode until Phase 8C.4)
  const handleSaveThreeStatement = (companyId, formState, originalYear) => {
    if (persistenceMode === 'authenticated') {
      showToast(
        'Financial statement backend sync arrives in a later phase.',
        'Demo Mode Only',
        'info'
      );
      return;
    }
    setDemoRawCompanies((prev) =>
      upsertThreeStatementRecord(prev, companyId, formState, originalYear)
    );
    const targetName =
      demoRawCompanies.find((c) => c.id === companyId)?.shortName || 'company';
    showToast(
      originalYear
        ? `Updated Three Statements (${formState.year}) for ${targetName}.`
        : `Added Three Statements (${formState.year}) for ${targetName}.`,
      'Statements Saved'
    );
  };

  const requestDeleteFinancialYear = (company, fy) => {
    if (persistenceMode === 'authenticated' && authFyRepository) {
      const fyLabel = fy.fiscalYear || fy.year;
      setConfirmState({
        open: true,
        title: `Delete ${fyLabel}?`,
        message: `Remove "${fyLabel}" from "${company.name}" in PostgreSQL? Any linked financial statements will also be deleted.`,
        confirmLabel: 'Delete Record',
        onConfirm: async () => {
          if (authFyMutating) return;
          setAuthFyMutating(true);
          try {
            const backendCompanyId = company.backendId ?? company.id;
            const fyId = fy.backendId ?? fy.id;
            const key = String(company.id);
            await authFyRepository.remove(backendCompanyId, fyId);
            setAuthFyByCompany((prev) => ({
              ...prev,
              [key]: (prev[key] || []).filter((row) => String(row.id) !== String(fy.id)),
            }));
            showToast(`Removed ${fyLabel} from ${company.shortName}.`, 'Record Deleted', 'info');
          } catch (err) {
            showToast(err?.message || 'Unable to delete financial year.', 'Delete Failed', 'error');
          } finally {
            setAuthFyMutating(false);
          }
        },
      });
      return;
    }
    setConfirmState({
      open: true,
      title: `Delete ${fy.year}?`,
      message: `Remove the ${fy.year} financial record from "${company.name}"? Dashboard KPIs and statements will automatically recalculate.`,
      confirmLabel: 'Delete Record',
      onConfirm: () => {
        setDemoRawCompanies((prev) => deleteFinancialYearRecord(prev, company.id, fy.year));
        showToast(`Removed ${fy.year} from ${company.shortName}.`, 'Record Deleted', 'info');
      },
    });
  };

  // CSV Import (demo mode only until statement migration phase)
  const handleImportCsvRows = (validRows) => {
    if (persistenceMode === 'authenticated') {
      showToast(
        'CSV financial data import remains in demo mode until statement sync is enabled.',
        'Demo Mode Only',
        'info'
      );
      return;
    }
    const { nextCompanies, importedCount, createdCompanies } = importValidCsvRows(
      demoRawCompanies,
      validRows
    );
    setDemoRawCompanies(nextCompanies);
    if (!demoSelectedId && nextCompanies[0]) {
      setDemoSelectedId(nextCompanies[0].id);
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
        setDemoRawCompanies(seeded);
        setDemoSelectedId(seeded[0]?.id || null);
        if (persistenceMode === 'demo') {
          setProfileCompanyId(seeded[0]?.id || null);
        }
        showToast('Illustrative sample portfolio restored.', 'Workspace Reset', 'info');
      },
    });
  };

  const handleOpenAuth = (initialMode = 'login') => {
    setAuthModal({ open: true, initialMode });
  };

  const handleLogout = () => {
    logout();
    setProfileCompanyId(null);
    showToast(
      'Signed out cleanly. Switched back to offline demo workspace with local data intact.',
      'Signed Out',
      'info'
    );
  };

  const handleAuthSuccess = ({ mode: authMode, user: authedUser }) => {
    const label = authedUser?.name || authedUser?.email || 'your account';
    showToast(
      authMode === 'register'
        ? `Account created and signed in as ${label}.`
        : `Welcome back, ${label}. Loading your PostgreSQL companies.`,
      authMode === 'register' ? 'Account Created' : 'Signed In'
    );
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
            persistenceMode={persistenceMode}
            isLoading={persistenceMode === 'authenticated' && authLoading}
            error={persistenceMode === 'authenticated' ? authError : null}
            onRetry={persistenceMode === 'authenticated' ? () => loadAuthenticatedCompanies() : null}
            legacyMigrationCount={migrationPlan?.pendingCount || 0}
            onOpenMigration={() => setMigrationModalOpen(true)}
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
            persistenceMode={persistenceMode}
            backendFinancialYears={activeBackendFinancialYears}
            isFyLoading={persistenceMode === 'authenticated' && authFyLoading}
            fyError={persistenceMode === 'authenticated' ? authFyError : null}
            isFyMutating={persistenceMode === 'authenticated' && authFyMutating}
            onRetryFinancialYears={
              persistenceMode === 'authenticated' && profileCompany
                ? () => loadFinancialYearsForCompany(profileCompany)
                : null
            }
            legacyFyMigrationCount={fyMigrationPlan?.pendingCount || 0}
            onOpenFyMigration={() => {
              setLastFyMigrationResult(null);
              setFyMigrationModalOpen(true);
            }}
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
      user={user}
      isAuthenticated={isAuthenticated}
      isAuthInitializing={isInitializing}
      onOpenAuth={handleOpenAuth}
      onLogout={handleLogout}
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
        persistenceMode={persistenceMode}
      />

      <LegacyMigrationModal
        open={migrationModalOpen}
        onClose={() => setMigrationModalOpen(false)}
        plan={migrationPlan}
        isMigrating={isMigrating}
        lastResult={lastMigrationResult}
        onConfirmMigrate={handleConfirmMigration}
      />

      {persistenceMode === 'authenticated' ? (
        <BackendFinancialYearModal
          open={fyModal.open}
          onClose={() => setFyModal({ open: false, company: null, record: null })}
          companyName={fyModal.company?.name || ''}
          existingYears={
            fyModal.company ? authFyByCompany[String(fyModal.company.id)] || [] : []
          }
          initialRecord={fyModal.record}
          onSubmit={handleSaveBackendFinancialYear}
        />
      ) : (
        <FinancialYearFormModal
          open={fyModal.open}
          onClose={() => setFyModal({ open: false, company: null, record: null })}
          companyName={fyModal.company?.name || ''}
          existingYears={fyModal.company?.financialYears || []}
          initialRecord={fyModal.record}
          onSubmit={handleSaveFinancialYear}
        />
      )}

      <LegacyFyMigrationModal
        open={fyMigrationModalOpen}
        onClose={() => setFyMigrationModalOpen(false)}
        companyName={profileCompany?.name || ''}
        plan={fyMigrationPlan}
        isMigrating={isMigratingFy}
        lastResult={lastFyMigrationResult}
        onConfirmMigrate={handleConfirmFyMigration}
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

      <AuthModal
        open={authModal.open}
        initialMode={authModal.initialMode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onAuthSuccess={handleAuthSuccess}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
