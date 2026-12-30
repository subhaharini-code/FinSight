import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { LegacyStmtMigrationModal } from './components/companies/LegacyStmtMigrationModal.jsx';
import { LegacyScenarioMigrationModal } from './components/companies/LegacyScenarioMigrationModal.jsx';
import { CsvImportModal } from './components/companies/CsvImportModal.jsx';
import { LegacyMigrationModal } from './components/companies/LegacyMigrationModal.jsx';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';

// Route-level code splitting for secondary analytics & management views (Phase 9C)
const CompaniesPage = lazy(() =>
  import('./pages/CompaniesPage.jsx').then((m) => ({ default: m.CompaniesPage }))
);
const CompanyProfilePage = lazy(() =>
  import('./pages/CompanyProfilePage.jsx').then((m) => ({ default: m.CompanyProfilePage }))
);
const FinancialStatementsPage = lazy(() =>
  import('./pages/FinancialStatementsPage.jsx').then((m) => ({
    default: m.FinancialStatementsPage,
  }))
);
const RatioAnalysisPage = lazy(() =>
  import('./pages/RatioAnalysisPage.jsx').then((m) => ({ default: m.RatioAnalysisPage }))
);
const RiskAnalysisPage = lazy(() =>
  import('./pages/RiskAnalysisPage.jsx').then((m) => ({ default: m.RiskAnalysisPage }))
);
const BenchmarkingPage = lazy(() =>
  import('./pages/BenchmarkingPage.jsx').then((m) => ({ default: m.BenchmarkingPage }))
);
const ScenarioSimulatorPage = lazy(() =>
  import('./pages/ScenarioSimulatorPage.jsx').then((m) => ({ default: m.ScenarioSimulatorPage }))
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage.jsx').then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage.jsx').then((m) => ({ default: m.SettingsPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="card-surface rounded-2xl p-8 flex flex-col items-center justify-center gap-3 min-h-[260px] text-center"
    >
      <div className="h-8 w-8 rounded-full border-2 border-copper-200 border-t-copper-600 animate-spin motion-reduce:animate-none" />
      <p className="text-sm font-semibold text-espresso-700">Loading FinSight module…</p>
      <p className="text-xs text-taupe">Preparing financial workspace &amp; visualizations</p>
    </div>
  );
}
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
import { createStatementRepository } from './services/statementRepository.js';
import { assembleBackendFyRecord } from './services/statementMapper.js';
import { normalizeBackendFiscalYear } from './services/financialYearMapper.js';
import {
  buildStmtMigrationPlan,
  loadStmtMigrationProgress,
  migrateLegacyStatements,
} from './services/statementMigration.js';
import {
  buildScenarioMigrationPlan,
  loadScenarioMigrationProgress,
  migrateLegacyScenarios,
} from './services/scenarioMigration.js';
import {
  createScenarioRepository,
  readLegacyLocalScenarios,
} from './services/scenarioRepository.js';
import { scenarioApi } from './services/scenarioApi.js';
import { statementApi } from './services/statementApi.js';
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

  // Authenticated PostgreSQL Three-Statement state (strictly isolated per user & FY)
  // Shape: { [`${companyId}:${fyId}`]: { incomeDto, balanceDto, cashFlowDto } }
  const [authStatementsByFy, setAuthStatementsByFy] = useState({});
  const [authStmtLoading, setAuthStmtLoading] = useState(false);
  const [authStmtError, setAuthStmtError] = useState(null);
  const [authStmtMutating, setAuthStmtMutating] = useState(false);
  const [stmtMigrationModalOpen, setStmtMigrationModalOpen] = useState(false);
  const [stmtMigrationProgress, setStmtMigrationProgress] = useState(() =>
    loadStmtMigrationProgress(null)
  );
  const [isMigratingStmt, setIsMigratingStmt] = useState(false);
  const [lastStmtMigrationResult, setLastStmtMigrationResult] = useState(null);

  // Authenticated PostgreSQL Saved Scenarios state (strictly isolated per user & company)
  const [authScenariosByCompany, setAuthScenariosByCompany] = useState({});
  const [authScenariosLoading, setAuthScenariosLoading] = useState(false);
  const [authScenariosError, setAuthScenariosError] = useState(null);
  const [authScenariosMutating, setAuthScenariosMutating] = useState(false);
  const [scenarioMigrationModalOpen, setScenarioMigrationModalOpen] = useState(false);
  const [scenarioMigrationProgress, setScenarioMigrationProgress] = useState(() =>
    loadScenarioMigrationProgress(null)
  );
  const [isMigratingScenarios, setIsMigratingScenarios] = useState(false);
  const [lastScenarioMigrationResult, setLastScenarioMigrationResult] = useState(null);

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

  const authStmtRepository = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return createStatementRepository({
      mode: 'authenticated',
      api: statementApi,
      userId: user.id,
    });
  }, [persistenceMode, user?.id]);

  const authScenarioRepository = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return createScenarioRepository({
      mode: 'authenticated',
      api: scenarioApi,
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
      setAuthStatementsByFy({});
      setAuthStmtError(null);
      setAuthStmtLoading(false);
      setStmtMigrationModalOpen(false);
      setLastStmtMigrationResult(null);
      setStmtMigrationProgress(loadStmtMigrationProgress(null));
      setAuthScenariosByCompany({});
      setAuthScenariosError(null);
      setAuthScenariosLoading(false);
      setScenarioMigrationModalOpen(false);
      setLastScenarioMigrationResult(null);
      setScenarioMigrationProgress(loadScenarioMigrationProgress(null));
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
    setAuthStatementsByFy({});
    setAuthStmtError(null);
    setStmtMigrationModalOpen(false);
    setLastStmtMigrationResult(null);
    setStmtMigrationProgress(loadStmtMigrationProgress(authRepository.userId));
    setAuthScenariosByCompany({});
    setAuthScenariosError(null);
    setScenarioMigrationModalOpen(false);
    setLastScenarioMigrationResult(null);
    setScenarioMigrationProgress(loadScenarioMigrationProgress(authRepository.userId));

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

  // Fetch PostgreSQL three statements for the active authenticated company across all its FYs
  const loadStatementsForCompany = useCallback(
    async (company, { signal } = {}) => {
      if (persistenceMode !== 'authenticated' || !authFyRepository || !authStmtRepository || !company) {
        return;
      }
      const expectedUserId = authStmtRepository.userId;
      const backendCompanyId = company.backendId ?? company.id;
      const companyKey = String(company.id);

      setAuthStmtLoading(true);
      setAuthStmtError(null);
      try {
        const fyList = await authFyRepository.listByCompany(backendCompanyId, { signal });
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthFyByCompany((prev) => ({ ...prev, [companyKey]: fyList }));

        const results = await Promise.all(
          fyList.map(async (fy) => {
            const fyBackendId = fy.backendId ?? fy.id;
            const bundle = await authStmtRepository.fetchAllForYear(backendCompanyId, fyBackendId, { signal });
            return { fyKey: `${companyKey}:${String(fy.id)}`, bundle };
          })
        );
        if (activeUserIdRef.current !== expectedUserId) return;

        setAuthStatementsByFy((prev) => {
          const next = { ...prev };
          results.forEach(({ fyKey, bundle }) => {
            next[fyKey] = bundle;
          });
          return next;
        });
      } catch (err) {
        if (err?.isAborted) return;
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthStmtError(err?.message || 'Unable to load financial statements from PostgreSQL.');
      } finally {
        if (activeUserIdRef.current === expectedUserId) {
          setAuthStmtLoading(false);
        }
      }
    },
    [persistenceMode, authFyRepository, authStmtRepository]
  );

  // Trigger statement hydration when viewing authenticated company across analysis/statement views
  useEffect(() => {
    if (persistenceMode !== 'authenticated' || !authSelectedId) return undefined;
    const activeCo = authCompanies.find((c) => c.id === authSelectedId) || authCompanies[0];
    if (!activeCo) return undefined;
    const controller = new AbortController();
    loadStatementsForCompany(activeCo, { signal: controller.signal });
    return () => controller.abort();
  }, [persistenceMode, authSelectedId, authCompanies.length, loadStatementsForCompany]);

  // Hydrate all companies into rich dashboard read-models
  // Authenticated mode strictly uses server-fetched FY statements (NEVER stale localStorage!)
  const companies = useMemo(() => {
    if (persistenceMode !== 'authenticated') {
      return rawCompanies.map(hydrateCompany);
    }
    return rawCompanies.map((company) => {
      const companyKey = String(company.id);
      const fyList = authFyByCompany[companyKey] || [];
      const hydratedYears = fyList
        .map((fy) => {
          const bundle = authStatementsByFy[`${companyKey}:${String(fy.id)}`];
          if (!bundle) return null;
          return assembleBackendFyRecord({
            financialYear: fy,
            incomeDto: bundle.incomeDto,
            balanceDto: bundle.balanceDto,
            cashFlowDto: bundle.cashFlowDto,
          });
        })
        .filter(Boolean);
      return hydrateCompany({ ...company, financialYears: hydratedYears });
    });
  }, [persistenceMode, rawCompanies, authFyByCompany, authStatementsByFy]);

  const activeStmtCompany = useMemo(() => {
    if (persistenceMode !== 'authenticated') return null;
    return authCompanies.find((c) => c.id === authSelectedId) || authCompanies[0] || null;
  }, [persistenceMode, authCompanies, authSelectedId]);

  const stmtMigrationPlan = useMemo(() => {
    if (persistenceMode !== 'authenticated' || !activeStmtCompany) return null;
    const companyKey = String(activeStmtCompany.id);
    const fyList = authFyByCompany[companyKey] || [];
    const legacyMatch = findLegacyCompanyForBackend(
      activeStmtCompany,
      legacyCompanies,
      migrationProgress.mapping
    );
    const existingByFy = {};
    fyList.forEach((fy) => {
      const fyId = fy.backendId ?? fy.id;
      const b = authStatementsByFy[`${companyKey}:${String(fy.id)}`];
      if (b) existingByFy[String(fyId)] = b;
    });
    return buildStmtMigrationPlan({
      backendCompanyId: activeStmtCompany.backendId ?? activeStmtCompany.id,
      backendFinancialYears: fyList,
      legacyCompany: legacyMatch,
      existingStatementsByFy: existingByFy,
      progress: stmtMigrationProgress,
    });
  }, [
    persistenceMode,
    activeStmtCompany,
    authFyByCompany,
    legacyCompanies,
    migrationProgress.mapping,
    authStatementsByFy,
    stmtMigrationProgress,
  ]);

  // Fetch PostgreSQL saved scenarios for the active authenticated company
  const loadScenariosForCompany = useCallback(
    async (company, { signal } = {}) => {
      if (persistenceMode !== 'authenticated' || !authScenarioRepository || !company) return;
      const expectedUserId = authScenarioRepository.userId;
      const backendCompanyId = company.backendId ?? company.id;
      const companyKey = String(company.id);

      setAuthScenariosLoading(true);
      setAuthScenariosError(null);
      try {
        const list = await authScenarioRepository.listByCompany(backendCompanyId, { signal });
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthScenariosByCompany((prev) => ({ ...prev, [companyKey]: list }));
      } catch (err) {
        if (err?.isAborted) return;
        if (activeUserIdRef.current !== expectedUserId) return;
        setAuthScenariosError(err?.message || 'Unable to load saved scenarios from PostgreSQL.');
      } finally {
        if (activeUserIdRef.current === expectedUserId) {
          setAuthScenariosLoading(false);
        }
      }
    },
    [persistenceMode, authScenarioRepository]
  );

  useEffect(() => {
    if (persistenceMode !== 'authenticated' || !activeStmtCompany || activePage !== 'scenario-simulator') {
      return undefined;
    }
    const controller = new AbortController();
    loadScenariosForCompany(activeStmtCompany, { signal: controller.signal });
    return () => controller.abort();
  }, [persistenceMode, activePage, activeStmtCompany?.id, loadScenariosForCompany]);

  const activeBackendScenarios = useMemo(() => {
    if (persistenceMode !== 'authenticated' || !activeStmtCompany) return [];
    return authScenariosByCompany[String(activeStmtCompany.id)] || [];
  }, [persistenceMode, activeStmtCompany, authScenariosByCompany]);

  const legacyScenarios = useMemo(() => {
    if (persistenceMode !== 'authenticated') return [];
    return readLegacyLocalScenarios();
  }, [persistenceMode, scenarioMigrationModalOpen]);

  const scenarioMigrationPlan = useMemo(() => {
    if (persistenceMode !== 'authenticated' || !activeStmtCompany) return null;
    const legacyMatch = findLegacyCompanyForBackend(
      activeStmtCompany,
      legacyCompanies,
      migrationProgress.mapping
    );
    return buildScenarioMigrationPlan({
      backendCompanyId: activeStmtCompany.backendId ?? activeStmtCompany.id,
      legacyCompanyId: legacyMatch?.id || null,
      legacyScenarios,
      backendScenarios: activeBackendScenarios,
      progress: scenarioMigrationProgress,
    });
  }, [
    persistenceMode,
    activeStmtCompany,
    legacyCompanies,
    migrationProgress.mapping,
    legacyScenarios,
    activeBackendScenarios,
    scenarioMigrationProgress,
  ]);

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

  // CRUD: Authenticated PostgreSQL Saved Scenarios (assumptions only — never modifies statements)
  const handleCreateBackendScenario = async (company, input) => {
    if (persistenceMode !== 'authenticated' || !authScenarioRepository) return null;
    if (authScenariosMutating) return null;
    const backendCompanyId = company.backendId ?? company.id;
    const key = String(company.id);

    setAuthScenariosMutating(true);
    try {
      const created = await authScenarioRepository.create(backendCompanyId, input);
      setAuthScenariosByCompany((prev) => ({
        ...prev,
        [key]: [created, ...(prev[key] || [])],
      }));
      showToast(`Saved scenario "${created.name}" to PostgreSQL.`, 'Scenario Saved');
      return created;
    } catch (err) {
      showToast(err?.message || 'Unable to save scenario.', 'Save Failed', 'error');
      throw err;
    } finally {
      setAuthScenariosMutating(false);
    }
  };

  const handleUpdateBackendScenario = async (company, scenario, patch) => {
    if (persistenceMode !== 'authenticated' || !authScenarioRepository) return null;
    if (authScenariosMutating) return null;
    const backendCompanyId = company.backendId ?? company.id;
    const scenarioId = scenario.backendId ?? scenario.id;
    const key = String(company.id);

    setAuthScenariosMutating(true);
    try {
      const updated = await authScenarioRepository.update(backendCompanyId, scenarioId, patch);
      setAuthScenariosByCompany((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((row) =>
          String(row.id) === String(updated.id) ? updated : row
        ),
      }));
      showToast(`Updated scenario "${updated.name}".`, 'Scenario Updated');
      return updated;
    } catch (err) {
      showToast(err?.message || 'Unable to update scenario.', 'Update Failed', 'error');
      throw err;
    } finally {
      setAuthScenariosMutating(false);
    }
  };

  const requestDeleteBackendScenario = (company, scenario) => {
    if (persistenceMode !== 'authenticated' || !authScenarioRepository) return;
    setConfirmState({
      open: true,
      title: `Delete "${scenario.name}"?`,
      message: `Remove saved scenario "${scenario.name}" from "${company.name}" in PostgreSQL? Actual financial statements will not be affected.`,
      confirmLabel: 'Delete Scenario',
      onConfirm: async () => {
        if (authScenariosMutating) return;
        setAuthScenariosMutating(true);
        try {
          const backendCompanyId = company.backendId ?? company.id;
          const scenarioId = scenario.backendId ?? scenario.id;
          const key = String(company.id);
          await authScenarioRepository.remove(backendCompanyId, scenarioId);
          setAuthScenariosByCompany((prev) => ({
            ...prev,
            [key]: (prev[key] || []).filter((row) => String(row.id) !== String(scenario.id)),
          }));
          showToast(`Deleted scenario "${scenario.name}".`, 'Scenario Deleted', 'info');
        } catch (err) {
          showToast(err?.message || 'Unable to delete scenario.', 'Delete Failed', 'error');
        } finally {
          setAuthScenariosMutating(false);
        }
      },
    });
  };

  const handleConfirmScenarioMigration = async (selectedMapKeys) => {
    if (
      persistenceMode !== 'authenticated' ||
      !user?.id ||
      !activeStmtCompany ||
      !scenarioMigrationPlan ||
      isMigratingScenarios
    ) {
      return;
    }
    const key = String(activeStmtCompany.id);
    setIsMigratingScenarios(true);
    try {
      const result = await migrateLegacyScenarios({
        userId: user.id,
        selectedMapKeys,
        planItems: scenarioMigrationPlan.items,
        backendScenarios: activeBackendScenarios,
        scenarioApi,
      });
      setScenarioMigrationProgress(result.progress);
      setLastScenarioMigrationResult(result);
      if (result.createdModels.length > 0) {
        setAuthScenariosByCompany((prev) => ({
          ...prev,
          [key]: [...result.createdModels, ...(prev[key] || [])],
        }));
      }
      if (result.failed.length === 0) {
        showToast(
          `Imported ${result.migrated.length} scenario(s)${
            result.skipped.length > 0 ? `, skipped ${result.skipped.length}` : ''
          }. Original localStorage data preserved.`,
          'Scenarios Imported'
        );
      } else {
        showToast(
          `${result.migrated.length} imported, ${result.failed.length} failed. Retry safely anytime.`,
          'Partial Import',
          'error'
        );
      }
    } finally {
      setIsMigratingScenarios(false);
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

  // CRUD: Phase 3 / 8C.5 Full Three Financial Statements
  const handleSaveThreeStatement = async (companyId, formState, originalYear) => {
    if (persistenceMode === 'authenticated' && authFyRepository && authStmtRepository) {
      if (authStmtMutating) return;
      const targetCompany = authCompanies.find((c) => String(c.id) === String(companyId));
      if (!targetCompany) throw new Error('Company not found in authenticated session.');
      const backendCompanyId = targetCompany.backendId ?? targetCompany.id;
      const companyKey = String(targetCompany.id);
      const normalizedFy = normalizeBackendFiscalYear(formState.year);

      setAuthStmtMutating(true);
      try {
        // Match existing backend FY (or create FY metadata if user added a new FY label)
        const existingYears = authFyByCompany[companyKey] || [];
        let targetFy = existingYears.find((fy) => {
          try {
            return normalizeBackendFiscalYear(fy.fiscalYear || fy.year) === normalizedFy;
          } catch {
            return false;
          }
        });
        if (!targetFy) {
          targetFy = await authFyRepository.create(backendCompanyId, {
            fiscalYear: normalizedFy,
            startDate: null,
            endDate: null,
            currency: 'INR_CR',
          });
          setAuthFyByCompany((prev) => ({
            ...prev,
            [companyKey]: [...(prev[companyKey] || []), targetFy].sort((a, b) =>
              String(a.fiscalYear).localeCompare(String(b.fiscalYear))
            ),
          }));
        }

        const fyBackendId = targetFy.backendId ?? targetFy.id;
        const bundle = await authStmtRepository.upsertAllForYear(
          backendCompanyId,
          fyBackendId,
          formState
        );
        setAuthStatementsByFy((prev) => ({
          ...prev,
          [`${companyKey}:${String(targetFy.id)}`]: bundle,
        }));
        showToast(
          `Saved Three Statements (${normalizedFy}) for ${targetCompany.shortName} in PostgreSQL.`,
          'Statements Saved'
        );
      } catch (err) {
        showToast(err?.message || 'Unable to save statements to PostgreSQL.', 'Save Failed', 'error');
        throw err;
      } finally {
        setAuthStmtMutating(false);
      }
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

  // Delete an individual statement (IS / BS / CF) in authenticated PostgreSQL mode
  const requestDeleteStatement = (company, fyRecord, section) => {
    if (persistenceMode !== 'authenticated' || !authStmtRepository) return;
    const sectionLabel =
      section === 'income'
        ? 'Income Statement'
        : section === 'balance'
        ? 'Balance Sheet'
        : 'Cash Flow Statement';
    setConfirmState({
      open: true,
      title: `Delete ${sectionLabel}?`,
      message: `Remove the ${sectionLabel} for ${fyRecord.year} (${company.name}) from PostgreSQL? The other statements and financial year record will remain untouched.`,
      confirmLabel: 'Delete Statement',
      onConfirm: async () => {
        if (authStmtMutating) return;
        setAuthStmtMutating(true);
        try {
          const backendCompanyId = company.backendId ?? company.id;
          const fyId = fyRecord.backendId ?? fyRecord.id;
          const key = `${String(company.id)}:${String(fyId)}`;
          if (section === 'income') {
            await authStmtRepository.deleteIncome(backendCompanyId, fyId);
          } else if (section === 'balance') {
            await authStmtRepository.deleteBalance(backendCompanyId, fyId);
          } else {
            await authStmtRepository.deleteCashFlow(backendCompanyId, fyId);
          }
          setAuthStatementsByFy((prev) => {
            const curr = prev[key] || { incomeDto: null, balanceDto: null, cashFlowDto: null };
            const field =
              section === 'income'
                ? 'incomeDto'
                : section === 'balance'
                ? 'balanceDto'
                : 'cashFlowDto';
            return { ...prev, [key]: { ...curr, [field]: null } };
          });
          showToast(`Deleted ${sectionLabel} for ${fyRecord.year}.`, 'Statement Deleted', 'info');
        } catch (err) {
          showToast(err?.message || 'Unable to delete statement.', 'Delete Failed', 'error');
        } finally {
          setAuthStmtMutating(false);
        }
      },
    });
  };

  // Explicit Legacy localStorage -> PostgreSQL Three-Statement migration
  const handleConfirmStmtMigration = async (selectedMapKeys) => {
    if (
      persistenceMode !== 'authenticated' ||
      !user?.id ||
      !activeStmtCompany ||
      !stmtMigrationPlan ||
      isMigratingStmt
    ) {
      return;
    }
    const companyKey = String(activeStmtCompany.id);
    setIsMigratingStmt(true);
    try {
      const result = await migrateLegacyStatements({
        userId: user.id,
        selectedMapKeys,
        planItems: stmtMigrationPlan.items,
        statementApi,
      });
      setStmtMigrationProgress(result.progress);
      setLastStmtMigrationResult(result);
      if (Object.keys(result.updatedByFy).length > 0) {
        setAuthStatementsByFy((prev) => {
          const next = { ...prev };
          Object.entries(result.updatedByFy).forEach(([fyId, patch]) => {
            const key = `${companyKey}:${String(fyId)}`;
            next[key] = {
              ...(next[key] || { incomeDto: null, balanceDto: null, cashFlowDto: null }),
              ...patch,
            };
          });
          return next;
        });
      }
      if (result.failed.length === 0) {
        showToast(
          `Imported ${result.migrated.length} statement(s)${
            result.skipped.length > 0 ? `, skipped ${result.skipped.length}` : ''
          }. Original localStorage data preserved.`,
          'Statements Imported'
        );
      } else {
        showToast(
          `${result.migrated.length} imported, ${result.failed.length} failed. Retry safely anytime.`,
          'Partial Import',
          'error'
        );
      }
    } finally {
      setIsMigratingStmt(false);
    }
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
            persistenceMode={persistenceMode}
            isLoading={persistenceMode === 'authenticated' && authStmtLoading}
            error={persistenceMode === 'authenticated' ? authStmtError : null}
            isMutating={persistenceMode === 'authenticated' && authStmtMutating}
            onRetry={
              persistenceMode === 'authenticated' && activeStmtCompany
                ? () => loadStatementsForCompany(activeStmtCompany)
                : null
            }
            onDeleteStatement={
              persistenceMode === 'authenticated' ? requestDeleteStatement : null
            }
            legacyStmtMigrationCount={stmtMigrationPlan?.pendingCount || 0}
            onOpenStmtMigration={() => {
              setLastStmtMigrationResult(null);
              setStmtMigrationModalOpen(true);
            }}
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
            persistenceMode={persistenceMode}
            backendScenarios={activeBackendScenarios}
            isScenariosLoading={persistenceMode === 'authenticated' && authScenariosLoading}
            scenariosError={persistenceMode === 'authenticated' ? authScenariosError : null}
            isScenariosMutating={persistenceMode === 'authenticated' && authScenariosMutating}
            onRetryScenarios={
              persistenceMode === 'authenticated' && activeStmtCompany
                ? () => loadScenariosForCompany(activeStmtCompany)
                : null
            }
            onCreateScenario={
              persistenceMode === 'authenticated' ? handleCreateBackendScenario : null
            }
            onUpdateScenario={
              persistenceMode === 'authenticated' ? handleUpdateBackendScenario : null
            }
            onDeleteScenario={
              persistenceMode === 'authenticated' ? requestDeleteBackendScenario : null
            }
            legacyScenarioMigrationCount={scenarioMigrationPlan?.pendingCount || 0}
            onOpenScenarioMigration={() => {
              setLastScenarioMigrationResult(null);
              setScenarioMigrationModalOpen(true);
            }}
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
          <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>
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

      <LegacyStmtMigrationModal
        open={stmtMigrationModalOpen}
        onClose={() => setStmtMigrationModalOpen(false)}
        companyName={activeStmtCompany?.name || ''}
        plan={stmtMigrationPlan}
        isMigrating={isMigratingStmt}
        lastResult={lastStmtMigrationResult}
        onConfirmMigrate={handleConfirmStmtMigration}
      />

      <LegacyScenarioMigrationModal
        open={scenarioMigrationModalOpen}
        onClose={() => setScenarioMigrationModalOpen(false)}
        companyName={activeStmtCompany?.name || ''}
        plan={scenarioMigrationPlan}
        isMigrating={isMigratingScenarios}
        lastResult={lastScenarioMigrationResult}
        onConfirmMigrate={handleConfirmScenarioMigration}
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
