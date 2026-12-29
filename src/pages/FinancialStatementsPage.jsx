import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronDown,
  Database,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  LUXE_EASE,
  ScrollReveal,
} from '../components/common/MotionPrimitives.jsx';
import { ExpandableStatementSection } from '../components/statements/ExpandableStatementSection.jsx';
import {
  BalanceEquilibriumScale,
  CashFlowBridgeChart,
  IncomeEquationRibbon,
  ValidationSummaryCard,
} from '../components/statements/StatementVisualWidgets.jsx';
import { ThreeStatementEditorModal } from '../components/statements/ThreeStatementEditorModal.jsx';
import { ACCOUNTING_ASSUMPTIONS } from '../utils/threeStatements.js';

const TABS = [
  { id: 'income', label: 'Income Statement' },
  { id: 'balance', label: 'Balance Sheet' },
  { id: 'cashFlow', label: 'Cash Flow Statement' },
];

export function FinancialStatementsPage({
  companies,
  selectedCompany,
  onSelectCompany,
  onSaveThreeStatement,
  persistenceMode = 'demo',
  isLoading = false,
  error = null,
  isMutating = false,
  onRetry = null,
  onDeleteStatement = null,
  legacyStmtMigrationCount = 0,
  onOpenStmtMigration = null,
}) {
  const [activeTab, setActiveTab] = useState('income');
  const [selectedYears, setSelectedYears] = useState([]);
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [editorState, setEditorState] = useState({ open: false, record: null });

  const allModels = selectedCompany?.threeStatements || [];
  const allYearLabels = useMemo(() => allModels.map((m) => m.year), [allModels]);

  // Reset selected years when company changes or years change
  useEffect(() => {
    setSelectedYears(allYearLabels);
  }, [selectedCompany?.id, allYearLabels.join('|')]);

  const activeModels = useMemo(() => {
    const chosen = allModels.filter((m) => selectedYears.includes(m.year));
    return chosen.length > 0 ? chosen : allModels;
  }, [allModels, selectedYears]);

  const latestModel = activeModels[activeModels.length - 1] || null;
  const columns = activeModels.map((m) => m.year);

  const toggleYear = (year) => {
    setSelectedYears((prev) => {
      if (prev.includes(year)) {
        if (prev.length === 1) return prev; // keep at least one year visible
        return prev.filter((y) => y !== year);
      }
      return allYearLabels.filter((y) => y === year || prev.includes(y));
    });
  };

  if (!selectedCompany) {
    return (
      <div className="rounded-3xl card-surface p-10 text-center text-sm text-taupe">
        Add a company in the Companies tab to build three-statement financial models.
      </div>
    );
  }

  const openNewYearEditor = () => setEditorState({ open: true, record: null });
  const openEditYearEditor = (yearLabel) => {
    const rawRec = (selectedCompany.financialYears || []).find((fy) => fy.year === yearLabel) || null;
    setEditorState({ open: true, record: rawRec });
  };

  const priorClosingCash = (() => {
    if (allModels.length === 0) return null;
    const last = allModels[allModels.length - 1];
    return last.cashFlow.lines.closingCash ?? last.balance.lines.cashAndEquivalents ?? null;
  })();

  // Helper to collect multi-year row values strictly (null stays null)
  const makeMultiRow = (label, accessor, kind = 'input', formula = '') => ({
    label,
    kind,
    formula,
    values: activeModels.map((m) => accessor(m)),
  });

  const incomeSections = [
    {
      title: 'Revenue & Gross Profitability',
      badge: 'Core Ops',
      rows: [
        makeMultiRow('Revenue', (m) => m.income.lines.revenue, 'input'),
        makeMultiRow('Cost of Goods Sold', (m) => m.income.lines.cogs, 'input'),
        makeMultiRow('Gross Profit', (m) => m.income.lines.grossProfit, 'calculated', 'Revenue − Cost of Goods Sold'),
      ],
    },
    {
      title: 'Operating Earnings (EBITDA & EBIT)',
      badge: 'Margins',
      rows: [
        makeMultiRow('Other Operating Income', (m) => m.income.lines.otherOperatingIncome, 'input'),
        makeMultiRow('Operating Expenses', (m) => m.income.lines.operatingExpenses, 'input'),
        makeMultiRow(
          'EBITDA',
          (m) => m.income.lines.ebitda,
          'calculated',
          'Gross Profit + Other Operating Income − Operating Expenses'
        ),
        makeMultiRow('Depreciation & Amortization', (m) => m.income.lines.depreciation, 'input'),
        makeMultiRow('EBIT (Operating Profit)', (m) => m.income.lines.ebit, 'calculated', 'EBITDA − Depreciation & Amortization'),
      ],
    },
    {
      title: 'Financing, Tax & Bottom Line',
      badge: 'Net Result',
      accentSubtotal: true,
      rows: [
        makeMultiRow('Finance Costs / Interest Expense', (m) => m.income.lines.financeCosts, 'input'),
        makeMultiRow('Profit Before Tax (PBT)', (m) => m.income.lines.pbt, 'calculated', 'EBIT − Finance Costs'),
        makeMultiRow('Tax Expense (Accrual)', (m) => m.income.lines.taxExpense, 'input'),
        makeMultiRow('Net Profit After Tax (PAT)', (m) => m.income.lines.pat, 'total', 'PBT − Tax Expense'),
      ],
    },
  ];

  const balanceSections = [
    {
      title: 'Assets — Current Assets',
      badge: 'Short-Term',
      rows: [
        makeMultiRow('Cash & Cash Equivalents', (m) => m.balance.lines.cashAndEquivalents, 'input'),
        makeMultiRow('Accounts Receivable', (m) => m.balance.lines.accountsReceivable, 'input'),
        makeMultiRow('Inventory', (m) => m.balance.lines.inventory, 'input'),
        makeMultiRow('Other Current Assets', (m) => m.balance.lines.otherCurrentAssets, 'input'),
        makeMultiRow('Total Current Assets', (m) => m.balance.lines.totalCurrentAssets, 'calculated', 'Sum of current assets'),
      ],
    },
    {
      title: 'Assets — Non-Current Assets',
      badge: 'Long-Term',
      accentSubtotal: true,
      rows: [
        makeMultiRow('Property, Plant & Equipment', (m) => m.balance.lines.ppe, 'input'),
        makeMultiRow('Intangible Assets', (m) => m.balance.lines.intangibleAssets, 'input'),
        makeMultiRow('Other Non-current Assets', (m) => m.balance.lines.otherNonCurrentAssets, 'input'),
        makeMultiRow('Total Non-current Assets', (m) => m.balance.lines.totalNonCurrentAssets, 'calculated', 'Sum of non-current assets'),
        makeMultiRow('Total Assets', (m) => m.balance.lines.totalAssets, 'total', 'Total Current Assets + Total Non-current Assets'),
      ],
    },
    {
      title: 'Liabilities — Current & Non-Current',
      badge: 'Claims',
      rows: [
        makeMultiRow('Accounts Payable', (m) => m.balance.lines.accountsPayable, 'input'),
        makeMultiRow('Short-term Borrowings', (m) => m.balance.lines.shortTermBorrowings, 'input'),
        makeMultiRow('Other Current Liabilities', (m) => m.balance.lines.otherCurrentLiabilities, 'input'),
        makeMultiRow('Total Current Liabilities', (m) => m.balance.lines.totalCurrentLiabilities, 'calculated', 'Sum of current liabilities'),
        makeMultiRow('Long-term Debt', (m) => m.balance.lines.longTermDebt, 'input'),
        makeMultiRow('Other Non-current Liabilities', (m) => m.balance.lines.otherNonCurrentLiabilities, 'input'),
        makeMultiRow('Total Non-current Liabilities', (m) => m.balance.lines.totalNonCurrentLiabilities, 'calculated', 'Sum of non-current liabilities'),
        makeMultiRow('Total Liabilities', (m) => m.balance.lines.totalLiabilities, 'total', 'Total Current + Non-current Liabilities'),
      ],
    },
    {
      title: "Shareholders' Equity & Check",
      badge: 'Net Worth',
      accentSubtotal: true,
      rows: [
        makeMultiRow('Share Capital', (m) => m.balance.lines.shareCapital, 'input'),
        makeMultiRow('Retained Earnings', (m) => m.balance.lines.retainedEarnings, 'input'),
        makeMultiRow('Other Equity', (m) => m.balance.lines.otherEquity, 'input'),
        makeMultiRow("Total Shareholders' Equity", (m) => m.balance.lines.totalEquity, 'calculated', 'Share Capital + Retained Earnings + Other Equity'),
        makeMultiRow(
          'Total Liabilities & Equity',
          (m) => m.balance.lines.totalLiabilitiesAndEquity,
          'total',
          'Must equal Total Assets'
        ),
      ],
    },
  ];

  const cashFlowSections = [
    {
      title: 'Operating Activities (Indirect Method)',
      badge: 'Accrual → Cash',
      rows: [
        makeMultiRow('Net Profit Before Tax (Accrual)', (m) => m.cashFlow.lines.profitBeforeTax, 'input'),
        makeMultiRow('Depreciation & Amortization (Add-back)', (m) => m.cashFlow.lines.depreciation, 'input'),
        makeMultiRow('Changes in Working Capital', (m) => m.cashFlow.lines.workingCapitalChanges, 'input'),
        makeMultiRow('Taxes Paid (Cash Outflow)', (m) => m.cashFlow.lines.taxesPaid, 'input'),
        makeMultiRow(
          'Net Cash from Operating Activities',
          (m) => m.cashFlow.lines.ocf,
          'total',
          'PBT + D&A + Working Capital Changes − Taxes Paid'
        ),
      ],
    },
    {
      title: 'Investing Activities',
      badge: 'Capital Allocation',
      rows: [
        makeMultiRow('Capital Expenditure (Outflow)', (m) => m.cashFlow.lines.capex, 'input'),
        makeMultiRow('Purchase / Sale of Investments', (m) => m.cashFlow.lines.investmentsNet, 'input'),
        makeMultiRow('Other Investing Activities', (m) => m.cashFlow.lines.otherInvesting, 'input'),
        makeMultiRow(
          'Net Cash from Investing Activities',
          (m) => m.cashFlow.lines.icf,
          'total',
          '−CapEx + Investments Net + Other Investing'
        ),
      ],
    },
    {
      title: 'Financing Activities',
      badge: 'Capital Structure',
      rows: [
        makeMultiRow('Borrowings Raised', (m) => m.cashFlow.lines.borrowingsRaised, 'input'),
        makeMultiRow('Debt Repaid (Outflow)', (m) => m.cashFlow.lines.debtRepaid, 'input'),
        makeMultiRow('Equity Issued', (m) => m.cashFlow.lines.equityIssued, 'input'),
        makeMultiRow('Dividends Paid (Outflow)', (m) => m.cashFlow.lines.dividendsPaid, 'input'),
        makeMultiRow(
          'Net Cash from Financing Activities',
          (m) => m.cashFlow.lines.fcf,
          'total',
          'Borrowings Raised − Debt Repaid + Equity Issued − Dividends Paid'
        ),
      ],
    },
    {
      title: 'Net Change & Cash Bridge Reconciliation',
      badge: 'Closing Cash',
      accentSubtotal: true,
      rows: [
        makeMultiRow('Net Change in Cash', (m) => m.cashFlow.lines.netChangeInCash, 'calculated', 'OCF + Investing CF + Financing CF'),
        makeMultiRow('Opening Cash & Equivalents', (m) => m.cashFlow.lines.openingCash, 'input'),
        makeMultiRow('Closing Cash & Equivalents', (m) => m.cashFlow.lines.closingCash, 'total', 'Opening Cash + Net Change in Cash'),
      ],
    },
  ];

  const activeSections =
    activeTab === 'income'
      ? incomeSections
      : activeTab === 'balance'
      ? balanceSections
      : cashFlowSections;

  const activeValidation = latestModel ? latestModel[activeTab]?.validation : null;

  const statusDotColor = (tabId) => {
    if (!latestModel) return 'bg-sand-dark';
    const st = latestModel[tabId]?.validation?.status;
    if (st === 'valid') return 'bg-sage';
    if (st === 'error') return 'bg-terracotta';
    return 'bg-ochre';
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-6"
      >
        <motion.div
          animate={{ x: [0, -18, 0], y: [0, 12, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-copper-200/30 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {persistenceMode === 'authenticated' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft border border-sage-border px-2.5 py-0.5 text-[11px] font-bold text-sage">
                  <Database className="h-3 w-3" />
                  PostgreSQL · Synced (₹ Cr)
                </span>
              ) : (
                <DemoDataBadge
                  label={
                    selectedCompany.isIllustrative
                      ? 'Illustrative · Unaudited Demo Data (₹ Cr)'
                      : 'Management Entry · Unaudited (₹ Cr)'
                  }
                />
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
                <Sparkles className="h-3 w-3 text-copper-600" />
                Phase 3 · Three Statements
              </span>
            </div>
            <p className="text-sm text-taupe">
              Integrated Income Statement, Balance Sheet &amp; Indirect Cash Flow model for{' '}
              <strong className="text-espresso">{selectedCompany.name}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CompanySelector
              companies={companies}
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
            {persistenceMode === 'authenticated' && legacyStmtMigrationCount > 0 && onOpenStmtMigration && (
              <ActionButton
                variant="secondary"
                onClick={onOpenStmtMigration}
                disabled={isMutating}
                className="text-xs py-2.5"
              >
                <Database className="h-3.5 w-3.5" />
                Import Local ({legacyStmtMigrationCount})
              </ActionButton>
            )}
            {latestModel && (
              <ActionButton
                variant="secondary"
                onClick={() => openEditYearEditor(latestModel.year)}
                disabled={isMutating}
                className="text-xs py-2.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit {latestModel.year}
              </ActionButton>
            )}
            {persistenceMode === 'authenticated' && latestModel && onDeleteStatement && (
              <button
                type="button"
                disabled={isMutating}
                onClick={() => {
                  const rawRec = (selectedCompany.financialYears || []).find((fy) => fy.year === latestModel.year);
                  if (rawRec) onDeleteStatement(selectedCompany, rawRec, activeTab);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-border bg-terracotta-soft px-3 py-2.5 text-xs font-bold text-terracotta hover:brightness-95 transition-all disabled:opacity-50"
                title={`Delete ${TABS.find((t) => t.id === activeTab)?.label || 'statement'} for ${latestModel.year}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete {activeTab === 'income' ? 'IS' : activeTab === 'balance' ? 'BS' : 'CF'}
              </button>
            )}
            <ActionButton onClick={openNewYearEditor} disabled={isMutating} className="text-xs py-2.5">
              <Plus className="h-4 w-4" />
              Add FY Statements
            </ActionButton>
          </div>
        </div>
      </motion.section>

      {persistenceMode === 'authenticated' && error && (
        <div className="rounded-2xl border border-terracotta-border bg-terracotta-soft px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2 text-xs font-semibold text-terracotta">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error} — demo data is never substituted.</span>
          </div>
          {onRetry && (
            <ActionButton variant="secondary" onClick={onRetry} className="text-xs py-1.5 shrink-0">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </ActionButton>
          )}
        </div>
      )}

      {persistenceMode === 'authenticated' && isLoading ? (
        <div className="rounded-3xl card-surface p-12 text-center space-y-3">
          <RefreshCw className="mx-auto h-7 w-7 text-copper-600 animate-spin" />
          <h3 className="text-base font-bold text-espresso">Loading statements from PostgreSQL...</h3>
          <p className="text-sm text-taupe">Fetching Income Statement, Balance Sheet, and Cash Flow records.</p>
        </div>
      ) : allModels.length === 0 ? (
        <div className="rounded-3xl card-surface p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-espresso">
            No financial statements recorded for {selectedCompany.shortName}
          </h3>
          <p className="text-sm text-taupe max-w-md mx-auto">
            {persistenceMode === 'authenticated'
              ? 'Enter three-statement figures for an existing financial year in PostgreSQL (or import matching local records).'
              : 'Create your first complete three-statement financial year record to unlock waterfall formulas, the balance equilibrium scale, and cash reconciliation.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <ActionButton onClick={openNewYearEditor}>
              <Plus className="h-4 w-4" /> Add Three-Statement FY
            </ActionButton>
            {persistenceMode === 'authenticated' && legacyStmtMigrationCount > 0 && onOpenStmtMigration && (
              <ActionButton variant="secondary" onClick={onOpenStmtMigration}>
                <Database className="h-4 w-4" />
                Import Local ({legacyStmtMigrationCount})
              </ActionButton>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Tab Switcher & Interactive Multi-Year Selector */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-ivory-200 p-1.5 border border-sand/80 self-start">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                      active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="threeStmtMainTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-ivory-50 shadow-soft border border-copper-200/80"
                      />
                    )}
                    <span className={`relative z-10 h-2 w-2 rounded-full ${statusDotColor(tab.id)}`} />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Multi-Year Pill Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-taupe mr-1">
                <Calendar className="h-3.5 w-3.5 text-copper-600" />
                Compare Years:
              </span>
              {allYearLabels.map((yr) => {
                const isSelected = selectedYears.includes(yr);
                return (
                  <motion.button
                    key={yr}
                    type="button"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleYear(yr)}
                    className={`rounded-full px-3 py-1 text-xs font-bold border transition-all ${
                      isSelected
                        ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-soft'
                        : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300 hover:text-espresso'
                    }`}
                  >
                    {yr}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Active Statement Animated Visual Hero */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${latestModel?.year}-${selectedCompany.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: LUXE_EASE }}
            >
              {activeTab === 'income' && <IncomeEquationRibbon model={latestModel} />}
              {activeTab === 'balance' && <BalanceEquilibriumScale model={latestModel} />}
              {activeTab === 'cashFlow' && <CashFlowBridgeChart model={latestModel} />}
            </motion.div>
          </AnimatePresence>

          {/* Validation Summary Card */}
          <ValidationSummaryCard
            title={TABS.find((t) => t.id === activeTab)?.label || 'Statement'}
            validation={activeValidation}
          />

          {/* Expandable Multi-Year Statement Table */}
          <motion.div
            key={`table-${activeTab}-${selectedCompany.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: LUXE_EASE }}
            className="rounded-3xl card-surface overflow-hidden"
          >
            {/* Column Headers */}
            <div className="overflow-x-auto border-b border-sand bg-ivory-200/80">
              <table className="w-full text-left border-collapse min-w-[660px]">
                <thead>
                  <tr className="text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                    <th className="py-3.5 px-6 w-[40%]">Line Item (₹ Crores)</th>
                    {columns.map((col) => (
                      <th key={col} className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{col}</span>
                          <button
                            type="button"
                            onClick={() => openEditYearEditor(col)}
                            className="inline-flex h-5 w-5 items-center justify-center rounded bg-ivory-50 border border-sand text-taupe hover:text-copper-700 hover:border-copper-300 transition-colors"
                            title={`Edit ${col}`}
                            aria-label={`Edit ${col}`}
                          >
                            <Pencil className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="py-3.5 px-6 text-right w-[120px]">YoY Δ</th>
                  </tr>
                </thead>
              </table>
            </div>

            {activeSections.map((section) => (
              <ExpandableStatementSection
                key={`${activeTab}-${section.title}`}
                title={section.title}
                badge={section.badge}
                rows={section.rows}
                columns={columns}
                accentSubtotal={section.accentSubtotal}
              />
            ))}
          </motion.div>

          {/* Scroll-triggered Accounting Assumptions Panel */}
          <ScrollReveal>
            <div className="rounded-3xl card-surface overflow-hidden">
              <button
                type="button"
                onClick={() => setAssumptionsOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-3 px-6 py-4 text-left hover:bg-ivory-200/45 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-xl bg-ivory-200 border border-sand flex items-center justify-center text-espresso-700">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-espresso">
                      Accounting Treatment, Assumptions &amp; Disclaimer
                    </h3>
                    <p className="text-xs text-taupe">
                      Formula definitions, units (₹ Cr), missing-vs-zero policy &amp; Indirect Method notes
                    </p>
                  </div>
                </div>
                <motion.span animate={{ rotate: assumptionsOpen ? 180 : 0 }}>
                  <ChevronDown className="h-4 w-4 text-taupe" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {assumptionsOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: LUXE_EASE }}
                    className="overflow-hidden border-t border-ivory-300"
                  >
                    <ul className="px-6 py-4 space-y-2 text-xs text-roast list-disc pl-10 leading-relaxed">
                      {ACCOUNTING_ASSUMPTIONS.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </>
      )}

      {/* Three-Statement Modal Editor */}
      <ThreeStatementEditorModal
        open={editorState.open}
        onClose={() => setEditorState({ open: false, record: null })}
        companyName={selectedCompany.name}
        existingYears={selectedCompany.financialYears || []}
        initialYearRecord={editorState.record}
        priorClosingCash={priorClosingCash}
        persistenceMode={persistenceMode}
        onSave={(form, origYear) => onSaveThreeStatement?.(selectedCompany.id, form, origYear)}
      />
    </div>
  );
}
