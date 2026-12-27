import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Building2,
  FileSpreadsheet,
  Landmark,
  MapPin,
  Plus,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  LUXE_EASE,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
} from '../components/common/MotionPrimitives.jsx';
import { KpiCard } from '../components/dashboard/KpiCard.jsx';
import { RevenueProfitChart } from '../components/dashboard/RevenueProfitChart.jsx';
import { FinancialHealthPanel } from '../components/dashboard/FinancialHealthPanel.jsx';
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard.jsx';
import { RECENT_ACTIVITIES } from '../data/mockData.js';

export function OverviewPage({
  companies,
  selectedCompany,
  onSelectCompany,
  onNavigate,
  onAddCompany,
  onAddFinancialYear,
  onViewProfile,
}) {
  if (!selectedCompany) {
    return (
      <div className="rounded-3xl card-surface p-12 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
          <Building2 className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-semibold text-espresso">
          Welcome to FinSight
        </h2>
        <p className="text-sm text-taupe max-w-md mx-auto">
          Your portfolio workspace is currently empty. Add a company or import a CSV to populate executive KPIs and credit analytics.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <ActionButton onClick={onAddCompany}>
            <Plus className="h-4 w-4" /> Add Company
          </ActionButton>
          <ActionButton variant="secondary" onClick={() => onNavigate('companies')}>
            Manage Companies
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome header & company selector */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: LUXE_EASE }}
        className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-7"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-copper-200/30 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-28 h-48 w-72 rounded-full bg-ivory-300/70 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              {selectedCompany.isIllustrative ? (
                <DemoDataBadge label="Illustrative Demo Data" />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-border bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
                  User-Managed Company · LocalStorage
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory-200/90 border border-sand/70 px-3 py-1 text-[11px] font-semibold text-espresso-700">
                <MapPin className="h-3 w-3 text-copper-600" />
                {selectedCompany.headquarters}
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-espresso leading-tight">
              Good afternoon, <span className="text-copper-gradient">Ananya</span>
            </h2>
            <p className="text-sm text-taupe leading-relaxed">
              Executive financial overview and credit risk pulse for{' '}
              <button
                type="button"
                onClick={() => onViewProfile(selectedCompany.id)}
                className="font-bold text-espresso hover:text-copper-700 underline decoration-copper-300 underline-offset-2 transition-colors"
              >
                {selectedCompany.name}
              </button>
              . Monitor revenue momentum, liquidity cushion, and balance-sheet resilience at a glance.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <CompanySelector
              companies={companies}
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
            <ActionButton
              onClick={() =>
                selectedCompany.hasFinancials
                  ? onNavigate('scenario-simulator')
                  : onAddFinancialYear(selectedCompany)
              }
              className="whitespace-nowrap"
            >
              {selectedCompany.hasFinancials ? 'Run Stress Test' : 'Add FY Data'}
              <ArrowRight className="h-4 w-4" />
            </ActionButton>
          </div>
        </div>
      </motion.section>

      {/* If newly created company has 0 financial years yet, show prompt CTA */}
      {!selectedCompany.hasFinancials ? (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl card-surface p-10 text-center space-y-4"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-espresso">
            No financial data recorded for {selectedCompany.shortName}
          </h3>
          <p className="text-sm text-taupe max-w-lg mx-auto">
            Add at least one financial year to automatically generate KPI cards, revenue &amp; profit trend curves, ratios, and composite credit risk scoring.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <ActionButton onClick={() => onAddFinancialYear(selectedCompany)}>
              <Plus className="h-4 w-4" />
              Add Financial Year
            </ActionButton>
            <ActionButton variant="secondary" onClick={() => onViewProfile(selectedCompany.id)}>
              Open Company Profile
            </ActionButton>
          </div>
        </motion.section>
      ) : (
        <>
          {/* Four Primary KPI Cards */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            <StaggerItem>
              <KpiCard
                title="Total Revenue"
                metric={selectedCompany.kpis.revenue}
                icon={Wallet}
                index={0}
                sparklineId={`rev-${selectedCompany.id}`}
                accentTone="copper"
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                title="Net Profit"
                metric={selectedCompany.kpis.netProfit}
                icon={TrendingUp}
                index={1}
                sparklineId={`np-${selectedCompany.id}`}
                accentTone="espresso"
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                title="Current Ratio"
                metric={selectedCompany.kpis.currentRatio}
                icon={Activity}
                index={2}
                sparklineId={`cr-${selectedCompany.id}`}
                accentTone="copper"
              />
            </StaggerItem>
            <StaggerItem>
              <KpiCard
                title="Debt-to-Equity"
                metric={selectedCompany.kpis.debtToEquity}
                icon={Scale}
                index={3}
                sparklineId={`de-${selectedCompany.id}`}
                accentTone="espresso"
              />
            </StaggerItem>
          </StaggerGrid>

          {/* Main Analytics Split: Revenue & Profit Chart + Financial Health */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-stretch">
            <div className="xl:col-span-8">
              <RevenueProfitChart company={selectedCompany} />
            </div>
            <div className="xl:col-span-4">
              <FinancialHealthPanel
                company={selectedCompany}
                onExploreRisk={() => onNavigate('risk-analysis')}
              />
            </div>
          </div>
        </>
      )}

      {/* Scroll-triggered Bottom Row */}
      <ScrollReveal>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          <div className="xl:col-span-8">
            <RecentActivityCard
              activities={RECENT_ACTIVITIES}
              onViewAll={() => onNavigate('reports')}
            />
          </div>

          <div className="xl:col-span-4 rounded-3xl card-surface p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-ivory-200 border border-sand text-espresso-700">
                  <Landmark className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-espresso">Underwriting Snapshot</h3>
                  <p className="text-xs text-taupe">Key analyst checkpoints</p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Lead Coverage Analyst', value: selectedCompany.analyst },
                  { label: 'Sector Classification', value: selectedCompany.sector },
                  { label: 'Reporting Period', value: selectedCompany.fiscalYear },
                  { label: 'Risk Classification', value: selectedCompany.riskTier },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 rounded-xl bg-ivory-200/70 border border-sand/60 px-3.5 py-2.5"
                  >
                    <span className="text-xs font-medium text-taupe">{row.label}</span>
                    <span className="text-xs font-bold text-espresso text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <ActionButton
                variant="secondary"
                onClick={() => onViewProfile(selectedCompany.id)}
                className="text-xs py-2"
              >
                Company Profile
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => onNavigate('financial-statements')}
                className="text-xs py-2"
              >
                Statements
              </ActionButton>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
