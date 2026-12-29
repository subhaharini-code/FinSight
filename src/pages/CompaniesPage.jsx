import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Database,
  Eye,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  AnimatedProgressBar,
  LUXE_EASE,
  StaggerGrid,
  StaggerItem,
} from '../components/common/MotionPrimitives.jsx';

export function CompaniesPage({
  companies,
  selectedCompany,
  onSelectCompany,
  onNavigate,
  onViewProfile,
  onAddCompany,
  onEditCompany,
  onDeleteCompany,
  onOpenCsvImport,
  onResetDemo,
  persistenceMode = 'demo',
  isLoading = false,
  error = null,
  onRetry = null,
  legacyMigrationCount = 0,
  onOpenMigration = null,
}) {
  const [filterIndustry, setFilterIndustry] = useState('All');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards');

  const industries = useMemo(
    () => ['All', ...new Set(companies.map((c) => c.industry || c.sector).filter(Boolean))],
    [companies]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      const ind = c.industry || c.sector || '';
      const matchIndustry = filterIndustry === 'All' || ind === filterIndustry;
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.ticker || '').toLowerCase().includes(q) ||
        ind.toLowerCase().includes(q);
      return matchIndustry && matchQuery;
    });
  }, [companies, filterIndustry, query]);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {persistenceMode === 'authenticated' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft border border-sage-border px-2.5 py-0.5 text-[11px] font-bold text-sage">
                <Database className="h-3 w-3" />
                PostgreSQL · Account Synced
              </span>
            ) : (
              <DemoDataBadge label="Phase 2 · LocalStorage Persisted" />
            )}
            <span className="rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
              {companies.length} {companies.length === 1 ? 'Company' : 'Companies'}
            </span>
          </div>
          <p className="text-sm text-taupe">
            Add, edit, inspect, delete, or bulk-import corporate entities and annual financial statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {persistenceMode === 'authenticated' && legacyMigrationCount > 0 && onOpenMigration && (
            <ActionButton variant="secondary" onClick={onOpenMigration} className="text-xs sm:text-sm">
              <Database className="h-4 w-4" />
              Migrate Local ({legacyMigrationCount})
            </ActionButton>
          )}
          <ActionButton variant="secondary" onClick={onOpenCsvImport} className="text-xs sm:text-sm">
            <Upload className="h-4 w-4" />
            Import CSV
          </ActionButton>
          <ActionButton onClick={onAddCompany} className="text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            Add Company
          </ActionButton>
        </div>
      </div>

      {/* Explicit Legacy LocalStorage Migration Banner (authenticated mode only) */}
      {persistenceMode === 'authenticated' && legacyMigrationCount > 0 && onOpenMigration && (
        <div className="rounded-2xl border border-copper-200 bg-copper-50/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-espresso-700">
            <Database className="h-4 w-4 text-copper-700 shrink-0 mt-0.5" />
            <p>
              <strong>{legacyMigrationCount} offline localStorage {legacyMigrationCount === 1 ? 'company' : 'companies'}</strong> detected from earlier sessions.
              Original data is untouched — review and migrate explicitly whenever ready.
            </p>
          </div>
          <ActionButton variant="secondary" onClick={onOpenMigration} className="text-xs py-2 shrink-0">
            Review &amp; Migrate
          </ActionButton>
        </div>
      )}

      {/* Backend Error Banner */}
      {error && (
        <div className="rounded-2xl border border-terracotta-border bg-terracotta-soft p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs font-semibold text-terracotta">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
          {onRetry && (
            <ActionButton variant="secondary" onClick={onRetry} className="text-xs py-1.5 shrink-0">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </ActionButton>
          )}
        </div>
      )}

      {/* Search, Industry Filter & View Mode Toggle */}
      <div className="rounded-2xl card-surface p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search companies by name or ticker..."
              className="w-full rounded-xl border border-sand bg-ivory-50 pl-10 pr-4 py-2 text-sm text-espresso placeholder:text-taupe-light focus:border-copper-400 focus:outline-none focus:ring-2 focus:ring-copper-200/60"
            />
          </div>

          <select
            value={filterIndustry}
            onChange={(e) => setFilterIndustry(e.target.value)}
            aria-label="Filter by industry"
            className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2 text-sm font-semibold text-espresso focus:border-copper-400 focus:outline-none focus:ring-2 focus:ring-copper-200/60 sm:min-w-[210px]"
          >
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind === 'All' ? 'All Industries' : ind}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="inline-flex rounded-xl bg-ivory-200 p-1 border border-sand/70">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'cards' ? 'text-copper-800' : 'text-taupe hover:text-espresso'
              }`}
              aria-label="Cards view"
            >
              {viewMode === 'cards' && (
                <motion.span
                  layoutId="companiesViewToggle"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                />
              )}
              <LayoutGrid className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'table' ? 'text-copper-800' : 'text-taupe hover:text-espresso'
              }`}
              aria-label="Table view"
            >
              {viewMode === 'table' && (
                <motion.span
                  layoutId="companiesViewToggle"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                />
              )}
              <List className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty / Loading States */}
      {isLoading ? (
        <div className="rounded-3xl card-surface p-12 text-center space-y-3">
          <RefreshCw className="mx-auto h-7 w-7 text-copper-600 animate-spin" />
          <h3 className="text-base font-bold text-espresso">Loading companies from PostgreSQL...</h3>
          <p className="text-sm text-taupe">Fetching corporate profiles belonging to your account.</p>
        </div>
      ) : companies.length === 0 ? (
        <div className="rounded-3xl card-surface p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
            <Building2 className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-espresso">
            {persistenceMode === 'authenticated'
              ? 'No companies saved in your account yet'
              : 'No companies in your workspace'}
          </h3>
          <p className="text-sm text-taupe max-w-md mx-auto">
            {persistenceMode === 'authenticated'
              ? 'Add your first corporate entity to PostgreSQL or migrate existing offline localStorage companies.'
              : 'Add your first corporate entity, import a CSV file, or restore the illustrative Phase 1 sample portfolio.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <ActionButton onClick={onAddCompany}>
              <Plus className="h-4 w-4" />
              Add First Company
            </ActionButton>
            {persistenceMode === 'authenticated' && legacyMigrationCount > 0 && onOpenMigration ? (
              <ActionButton variant="secondary" onClick={onOpenMigration}>
                <Database className="h-4 w-4" />
                Migrate Local ({legacyMigrationCount})
              </ActionButton>
            ) : (
              <>
                <ActionButton variant="secondary" onClick={onOpenCsvImport}>
                  <Upload className="h-4 w-4" />
                  Import CSV
                </ActionButton>
                <ActionButton variant="subtle" onClick={onResetDemo}>
                  <RotateCcw className="h-4 w-4" />
                  Restore Sample Data
                </ActionButton>
              </>
            )}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl card-surface p-10 text-center space-y-3">
          <h3 className="text-base font-bold text-espresso">No matching companies found</h3>
          <p className="text-sm text-taupe">
            Try clearing your search query or selecting a different industry filter.
          </p>
          <ActionButton
            variant="secondary"
            onClick={() => {
              setQuery('');
              setFilterIndustry('All');
            }}
            className="text-xs py-2"
          >
            Reset Filters
          </ActionButton>
        </div>
      ) : viewMode === 'cards' ? (
        <StaggerGrid key={`cards-${filterIndustry}-${query}`} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((company) => {
            const isActive = selectedCompany?.id === company.id;
            return (
              <StaggerItem key={company.id}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.25, ease: LUXE_EASE }}
                  className={`rounded-3xl card-surface p-6 transition-all h-full flex flex-col justify-between ${
                    isActive
                      ? 'border-copper-400 ring-1 ring-copper-200/80 shadow-card-hover'
                      : 'hover:border-copper-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="h-11 w-11 rounded-2xl bg-copper-hero text-ivory-50 flex items-center justify-center shrink-0 shadow-soft">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-espresso truncate">
                            {company.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-taupe">
                            <span className="font-bold text-copper-700">{company.ticker}</span>
                            <span>·</span>
                            <span>{company.industry}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {company.location}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="rounded-xl bg-copper-50 border border-copper-200 px-3 py-1 text-sm font-extrabold text-copper-800">
                          {company.creditRating}
                        </span>
                        <span className="text-[10px] font-semibold text-taupe">
                          {company.isIllustrative ? 'Sample' : 'Custom'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-ivory-200/65 border border-sand/60 p-3.5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                          Revenue
                        </p>
                        <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                          {company.hasFinancials ? `₹${company.kpis.revenue.value} Cr` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                          Net Profit
                        </p>
                        <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                          {company.hasFinancials ? `₹${company.kpis.netProfit.value} Cr` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                          Curr. Ratio
                        </p>
                        <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                          {company.hasFinancials ? `${company.kpis.currentRatio.value}x` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                          FY Count
                        </p>
                        <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                          {(company.financialYears || []).length} yr(s)
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-espresso-700">
                          <ShieldCheck className="h-3.5 w-3.5 text-copper-600" />
                          Credit Health Score
                        </span>
                        <span className="font-extrabold text-espresso tabular-nums">
                          {company.hasFinancials
                            ? `${company.healthScore} / 100 · ${company.riskTier}`
                            : 'Add FY data to score'}
                        </span>
                      </div>
                      <AnimatedProgressBar
                        value={company.hasFinancials ? company.healthScore : 0}
                        heightClass="h-2"
                      />
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-ivory-300 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewProfile(company.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sand bg-ivory-50 px-3 py-1.5 text-xs font-bold text-espresso-700 hover:border-copper-300 hover:text-copper-700 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCompany(company)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sand bg-ivory-50 text-espresso-700 hover:border-copper-300 hover:text-copper-700 transition-colors"
                        title="Edit company"
                        aria-label={`Edit ${company.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCompany(company)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-terracotta-border bg-terracotta-soft text-terracotta hover:brightness-95 transition-all"
                        title="Delete company"
                        aria-label={`Delete ${company.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <ActionButton
                      variant={isActive ? 'primary' : 'secondary'}
                      onClick={() => {
                        onSelectCompany(company.id);
                        onNavigate('overview');
                      }}
                      className="text-xs py-2 px-3.5"
                    >
                      {isActive ? 'Active Overview' : 'Dashboard'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </ActionButton>
                  </div>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      ) : (
        <div className="rounded-3xl card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-ivory-200/70 border-b border-sand/70 text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                  <th className="py-3.5 px-6">Company</th>
                  <th className="py-3.5 px-4">Industry</th>
                  <th className="py-3.5 px-4 text-right">FY Records</th>
                  <th className="py-3.5 px-4 text-right">Revenue</th>
                  <th className="py-3.5 px-4 text-center">Rating</th>
                  <th className="py-3.5 px-4 text-center">Source</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300/80 text-sm">
                {filtered.map((company) => (
                  <tr
                    key={company.id}
                    className={`transition-colors hover:bg-ivory-200/50 ${
                      selectedCompany?.id === company.id ? 'bg-copper-50/45' : ''
                    }`}
                  >
                    <td className="py-3.5 px-6">
                      <button
                        type="button"
                        onClick={() => onViewProfile(company.id)}
                        className="text-left group"
                      >
                        <p className="font-bold text-espresso group-hover:text-copper-700 transition-colors">
                          {company.name}
                        </p>
                        <p className="text-xs text-taupe">
                          {company.ticker} · {company.location}
                        </p>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-espresso-700">{company.industry}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-espresso">
                      {(company.financialYears || []).length}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-espresso">
                      {company.hasFinancials ? `₹${company.kpis.revenue.value} Cr` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="rounded-lg bg-copper-50 border border-copper-200 px-2.5 py-0.5 text-xs font-extrabold text-copper-800">
                        {company.creditRating}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold border ${
                          company.isIllustrative
                            ? 'bg-copper-50 text-copper-700 border-copper-200'
                            : 'bg-sage-soft text-sage border-sage-border'
                        }`}
                      >
                        {company.isIllustrative ? 'Sample' : 'Custom'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewProfile(company.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-ivory-50 text-espresso-700 hover:border-copper-300 hover:text-copper-700"
                          title="View profile"
                          aria-label={`View ${company.name} profile`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditCompany(company)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-ivory-50 text-espresso-700 hover:border-copper-300 hover:text-copper-700"
                          title="Edit company"
                          aria-label={`Edit ${company.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCompany(company)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-terracotta-border bg-terracotta-soft text-terracotta"
                          title="Delete company"
                          aria-label={`Delete ${company.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
