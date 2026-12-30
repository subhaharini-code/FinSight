import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  AnimatedProgressBar,
  LUXE_EASE,
} from '../components/common/MotionPrimitives.jsx';
import { computeNetProfitFromRecord, formatWebsiteHref, round } from '../utils/financialMetrics.js';

export function CompanyProfilePage({
  company,
  onBack,
  onOpenDashboard,
  onEditCompany,
  onDeleteCompany,
  onAddFinancialYear,
  onEditFinancialYear,
  onDeleteFinancialYear,
  onOpenCsvImport,
  persistenceMode = 'demo',
  isFyLoading = false,
  fyError = null,
  isFyMutating = false,
  onRetryFinancialYears = null,
  legacyFyMigrationCount = 0,
  onOpenFyMigration = null,
  backendFinancialYears = null,
}) {
  if (!company) {
    return (
      <div className="rounded-3xl card-surface p-10 text-center space-y-4">
        <p className="text-base font-bold text-espresso">Company not found</p>
        <p className="text-sm text-taupe">This entity may have been removed from your local workspace.</p>
        <ActionButton variant="secondary" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back to Companies
        </ActionButton>
      </div>
    );
  }

  const years =
    persistenceMode === 'authenticated' && Array.isArray(backendFinancialYears)
      ? backendFinancialYears
      : company.financialYears || [];

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-sand bg-ivory-50 px-3.5 py-2 text-xs font-bold text-espresso-700 hover:border-copper-300 hover:text-copper-800 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Companies
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            variant="secondary"
            onClick={() => onEditCompany(company)}
            className="text-xs py-2 px-3.5"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Profile
          </ActionButton>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onDeleteCompany(company)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-border bg-terracotta-soft px-3.5 py-2 text-xs font-bold text-terracotta hover:brightness-95 transition-all"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </motion.button>
          <ActionButton
            onClick={() => onOpenDashboard(company.id)}
            className="text-xs py-2 px-3.5"
          >
            View Dashboard
            <ArrowRight className="h-3.5 w-3.5" />
          </ActionButton>
        </div>
      </div>

      {/* Company Hero Profile Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="rounded-3xl card-surface p-6 sm:p-7 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-60 w-60 rounded-full bg-copper-200/25 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4 min-w-0 max-w-3xl">
            <div className="h-14 w-14 rounded-2xl bg-copper-hero text-ivory-50 flex items-center justify-center shrink-0 shadow-copper">
              <Building2 className="h-7 w-7" />
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-ivory-200 border border-sand px-2 py-0.5 text-[11px] font-bold text-espresso-700">
                  {company.ticker}
                </span>
                <span className="rounded-full bg-copper-50 border border-copper-200 px-2.5 py-0.5 text-[11px] font-bold text-copper-700">
                  {company.industry}
                </span>
                {company.isIllustrative ? (
                  <DemoDataBadge label="Illustrative Sample Entity" compact />
                ) : (
                  <span className="rounded-full bg-sage-soft border border-sage-border px-2.5 py-0.5 text-[11px] font-bold text-sage">
                    User-Managed Entry
                  </span>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-espresso">
                {company.name}
              </h2>

              <p className="text-sm text-roast leading-relaxed">
                {company.description || 'No business description provided yet. Click "Edit Profile" to add one.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-taupe font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-copper-600" />
                  {company.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-copper-600" />
                  Incorporated {company.incorporationYear || '—'}
                </span>
                {company.website && (
                  <a
                    href={formatWebsiteHref(company.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-copper-700 hover:text-copper-800 font-semibold"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {company.website.replace(/^https?:\/\//, '')}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Credit Summary Pill */}
          <div className="w-full lg:w-[270px] shrink-0 rounded-2xl bg-copper-hero p-5 text-ivory-50 shadow-copper space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-copper-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                Health Snapshot
              </span>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                {company.creditRating}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold tabular-nums">
                {company.hasFinancials ? `${company.healthScore}/100` : '—'}
              </span>
              <span className="text-xs text-copper-100">{years.length} FY record(s)</span>
            </div>
            {company.hasFinancials && (
              <AnimatedProgressBar
                value={company.healthScore}
                trackClassName="bg-white/20"
                barClassName="bg-ivory-50"
                heightClass="h-2"
              />
            )}
            <p className="text-[11px] text-copper-100/95">
              {company.hasFinancials
                ? `${company.riskTier} · Latest: ${company.fiscalYear}`
                : 'Add a financial year below to compute health score & ratios.'}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Latest Financial Summary Strip */}
      {company.hasFinancials && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Revenue', val: `₹${company.kpis.revenue.value} Cr`, sub: company.fiscalYear },
            { label: 'Net Profit (PAT)', val: `₹${company.kpis.netProfit.value} Cr`, sub: company.kpis.netProfit.subtitle },
            { label: 'Current Ratio', val: `${company.kpis.currentRatio.value}x`, sub: company.kpis.currentRatio.subtitle },
            { label: 'Debt-to-Equity', val: `${company.kpis.debtToEquity.value}x`, sub: company.kpis.debtToEquity.subtitle },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl card-surface p-4 sm:p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-taupe">{stat.label}</p>
              <p className="text-xl sm:text-2xl font-extrabold text-espresso tabular-nums mt-1">{stat.val}</p>
              <p className="text-xs text-taupe mt-1">{stat.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Financial Year Management Section */}
      <section className="rounded-3xl card-surface overflow-hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 sm:px-6 py-5 border-b border-sand/70">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center text-copper-600 shrink-0">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-espresso">Financial Year Records</h3>
                {persistenceMode === 'authenticated' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft border border-sage-border px-2 py-0.5 text-[10px] font-bold text-sage">
                    <Database className="h-3 w-3" />
                    PostgreSQL
                  </span>
                )}
              </div>
              <p className="text-xs text-taupe">
                {persistenceMode === 'authenticated'
                  ? 'Synced reporting periods stored in PostgreSQL. Duplicate fiscal years are blocked.'
                  : 'Manage annual statements (₹ Crores). Duplicate financial years are automatically blocked.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {persistenceMode === 'authenticated' && legacyFyMigrationCount > 0 && onOpenFyMigration && (
              <ActionButton
                variant="secondary"
                onClick={onOpenFyMigration}
                disabled={isFyMutating}
                className="text-xs py-2 px-3.5"
              >
                <Database className="h-3.5 w-3.5" />
                Import Local ({legacyFyMigrationCount})
              </ActionButton>
            )}
            {persistenceMode === 'demo' && (
              <ActionButton
                variant="secondary"
                onClick={onOpenCsvImport}
                className="text-xs py-2 px-3.5"
              >
                <Upload className="h-3.5 w-3.5" />
                Import CSV
              </ActionButton>
            )}
            <ActionButton
              onClick={() => onAddFinancialYear(company)}
              disabled={isFyMutating}
              className="text-xs py-2 px-3.5"
            >
              <Plus className="h-4 w-4" />
              Add Financial Year
            </ActionButton>
          </div>
        </div>

        {persistenceMode === 'authenticated' && fyError && (
          <div className="mx-5 sm:mx-6 mt-4 rounded-2xl border border-terracotta-border bg-terracotta-soft px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-2 text-xs font-semibold text-terracotta">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{fyError}</span>
            </div>
            {onRetryFinancialYears && (
              <ActionButton variant="secondary" onClick={onRetryFinancialYears} className="text-xs py-1.5 shrink-0">
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </ActionButton>
            )}
          </div>
        )}

        {persistenceMode === 'authenticated' && isFyLoading ? (
          <div className="p-10 text-center space-y-3">
            <RefreshCw className="mx-auto h-6 w-6 text-copper-600 animate-spin" />
            <h4 className="text-sm font-bold text-espresso">Loading financial years from PostgreSQL...</h4>
            <p className="text-xs text-taupe">Fetching reporting periods for {company.shortName}.</p>
          </div>
        ) : years.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
              <FileSpreadsheet className="h-6 w-6" />
            </div>
            <h4 className="text-base font-bold text-espresso">No financial years recorded yet</h4>
            <p className="text-sm text-taupe max-w-md mx-auto">
              {persistenceMode === 'authenticated'
                ? `Add your first reporting period for ${company.shortName} in PostgreSQL.`
                : `Enter annual financial data manually or upload a CSV file to unlock KPI cards, trend charts, ratios, and credit risk scoring for ${company.shortName}.`}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              <ActionButton onClick={() => onAddFinancialYear(company)} disabled={isFyMutating}>
                <Plus className="h-4 w-4" />
                Add First Financial Year
              </ActionButton>
              {persistenceMode === 'authenticated' && legacyFyMigrationCount > 0 && onOpenFyMigration && (
                <ActionButton variant="secondary" onClick={onOpenFyMigration} disabled={isFyMutating}>
                  <Database className="h-4 w-4" />
                  Import Local ({legacyFyMigrationCount})
                </ActionButton>
              )}
            </div>
          </div>
        ) : persistenceMode === 'authenticated' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-ivory-200/70 border-b border-sand/70 text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                  <th className="py-3.5 px-6">Fiscal Year</th>
                  <th className="py-3.5 px-4">Start Date</th>
                  <th className="py-3.5 px-4">End Date</th>
                  <th className="py-3.5 px-4">Currency</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300/80 text-sm">
                {years.map((fy) => (
                  <tr key={fy.id || fy.fiscalYear} className="hover:bg-ivory-200/45 transition-colors">
                    <td className="py-3.5 px-6 font-bold text-espresso">{fy.fiscalYear || fy.year}</td>
                    <td className="py-3.5 px-4 tabular-nums text-espresso-700">{fy.startDate || '—'}</td>
                    <td className="py-3.5 px-4 tabular-nums text-espresso-700">{fy.endDate || '—'}</td>
                    <td className="py-3.5 px-4">
                      <span className="rounded-lg bg-ivory-200 border border-sand px-2 py-0.5 text-[11px] font-bold text-espresso-700">
                        {fy.currency || 'INR_CR'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-taupe tabular-nums">
                      {fy.createdAt ? String(fy.createdAt).slice(0, 10) : '—'}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isFyMutating}
                          onClick={() => onEditFinancialYear(company, fy)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-ivory-50 text-espresso-700 hover:border-copper-300 hover:text-copper-700 transition-colors disabled:opacity-50"
                          title={`Edit ${fy.fiscalYear || fy.year}`}
                          aria-label={`Edit ${fy.fiscalYear || fy.year}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isFyMutating}
                          onClick={() => onDeleteFinancialYear(company, fy)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-terracotta-border bg-terracotta-soft text-terracotta hover:brightness-95 transition-all disabled:opacity-50"
                          title={`Delete ${fy.fiscalYear || fy.year}`}
                          aria-label={`Delete ${fy.fiscalYear || fy.year}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-6 py-3 text-[11px] text-taupe border-t border-ivory-300/70 bg-ivory-100/50">
              Showing PostgreSQL financial-year metadata only. Statement values are not fabricated; three-statement backend sync arrives in a subsequent phase.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-ivory-200/70 border-b border-sand/70 text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                  <th className="py-3.5 px-6">Financial Year</th>
                  <th className="py-3.5 px-4 text-right">Revenue</th>
                  <th className="py-3.5 px-4 text-right">EBITDA</th>
                  <th className="py-3.5 px-4 text-right">Net Profit</th>
                  <th className="py-3.5 px-4 text-right">Assets</th>
                  <th className="py-3.5 px-4 text-right">Curr. Ratio</th>
                  <th className="py-3.5 px-4 text-right">Debt/Equity</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300/80 text-sm">
                {years.map((fy) => {
                  const pat = computeNetProfitFromRecord(fy);
                  const cr = fy.currentLiabilities > 0 ? round(fy.currentAssets / fy.currentLiabilities, 2) : 0;
                  const de = fy.shareholdersEquity > 0 ? round(fy.totalDebt / fy.shareholdersEquity, 2) : 0;
                  return (
                    <tr key={fy.year} className="hover:bg-ivory-200/45 transition-colors">
                      <td className="py-3.5 px-6 font-bold text-espresso">{fy.year}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-espresso">₹{fy.revenue} Cr</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-espresso-700">₹{fy.ebitda} Cr</td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-copper-700">
                        ₹{pat} Cr
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-taupe-dark">₹{fy.totalAssets} Cr</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-espresso">{cr.toFixed(2)}x</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-espresso">{de.toFixed(2)}x</td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditFinancialYear(company, fy)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-ivory-50 text-espresso-700 hover:border-copper-300 hover:text-copper-700 transition-colors"
                            title={`Edit ${fy.year}`}
                            aria-label={`Edit ${fy.year}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteFinancialYear(company, fy)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-terracotta-border bg-terracotta-soft text-terracotta hover:brightness-95 transition-all"
                            title={`Delete ${fy.year}`}
                            aria-label={`Delete ${fy.year}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

