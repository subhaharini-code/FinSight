import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  Gauge,
  Layers,
  Sparkles,
} from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LUXE_EASE, ScrollReveal } from '../components/common/MotionPrimitives.jsx';
import { CategoryHealthPulse } from '../components/ratios/CategoryHealthPulse.jsx';
import { RatioCard } from '../components/ratios/RatioCard.jsx';
import { RatioTrendChart } from '../components/ratios/RatioTrendChart.jsx';
import {
  RATIO_CATEGORIES,
  RATIO_METHODOLOGY_NOTES,
} from '../utils/financialRatios.js';

export function RatioAnalysisPage({ companies, selectedCompany, onSelectCompany }) {
  const [category, setCategory] = useState('liquidity');
  const [selectedYear, setSelectedYear] = useState('');
  const [methodologyOpen, setMethodologyOpen] = useState(false);

  const ratioSeries = selectedCompany?.ratioEngine;
  const years = ratioSeries?.years || [];

  useEffect(() => {
    if (years.length > 0 && !years.includes(selectedYear)) {
      setSelectedYear(years[years.length - 1]);
    } else if (years.length === 0) {
      setSelectedYear('');
    }
  }, [selectedCompany?.id, years.join('|'), selectedYear]);

  const activeBundle = useMemo(() => {
    if (!ratioSeries || ratioSeries.byYear.length === 0) return null;
    return (
      ratioSeries.byYear.find((b) => b.year === selectedYear) ||
      ratioSeries.byYear[ratioSeries.byYear.length - 1]
    );
  }, [ratioSeries, selectedYear]);

  if (!selectedCompany || !selectedCompany.hasFinancials || !activeBundle) {
    return (
      <div className="space-y-6">
        {companies.length > 0 && selectedCompany && (
          <div className="flex justify-end">
            <CompanySelector
              companies={companies}
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
          </div>
        )}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl card-surface p-12 text-center space-y-3"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200 text-copper-600">
            <Gauge className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-espresso">No ratio data available yet</h3>
          <p className="text-sm text-taupe max-w-md mx-auto">
            Add at least one financial year in the Financial Statements or Company Profile tab to compute all 17 financial ratios automatically.
          </p>
        </motion.div>
      </div>
    );
  }

  const activeCatMeta = RATIO_CATEGORIES.find((c) => c.id === category) || RATIO_CATEGORIES[0];
  const categoryRatios = activeBundle.byCategory[category] || [];

  const matrixBadgeClass = (health) => {
    if (health === 'healthy') return 'bg-sage-soft text-sage border-sage-border';
    if (health === 'moderate') return 'bg-ochre-soft text-ochre border-ochre-border';
    if (health === 'concerning') return 'bg-terracotta-soft text-terracotta border-terracotta-border';
    if (health === 'not-applicable') return 'bg-copper-50 text-copper-700 border-copper-200';
    return 'bg-ivory-200 text-taupe border-sand';
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: LUXE_EASE }}
        className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <DemoDataBadge
              label={
                selectedCompany.isIllustrative
                  ? 'Illustrative Data · Guideline Ratios'
                  : 'Computed from Three Statements'
              }
            />
            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
              <Sparkles className="h-3 w-3 text-copper-600" />
              Phase 4 · 17 Ratios
            </span>
          </div>
          <p className="text-sm text-taupe">
            Live statement-linked diagnostics for{' '}
            <strong className="text-espresso">{selectedCompany.name}</strong> ·{' '}
            <span>{selectedCompany.industry}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CompanySelector
            companies={companies}
            selectedCompany={selectedCompany}
            onSelect={onSelectCompany}
          />
        </div>
      </motion.section>

      {/* Hero Category Health Pulse */}
      <CategoryHealthPulse
        bundle={activeBundle}
        categoryCount={RATIO_CATEGORIES.length}
        industry={selectedCompany.industry}
      />

      {/* Controls: 5 Category Tabs + Financial Year Pills */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-ivory-200 p-1.5 border border-sand/80 self-start">
          {RATIO_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            const count = (activeBundle.byCategory[cat.id] || []).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-[13px] font-bold transition-colors ${
                  active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ratioCategoryMainPill"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-ivory-50 shadow-soft border border-copper-200/80"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                    active ? 'bg-copper-100 text-copper-800' : 'bg-ivory-300 text-taupe'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Financial Year Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-taupe">
            <Calendar className="h-3.5 w-3.5 text-copper-600" />
            Fiscal Year:
          </span>
          {years.map((yr) => {
            const isSelected = yr === activeBundle.year;
            return (
              <motion.button
                key={yr}
                type="button"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedYear(yr)}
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

      {/* Category subtitle strip */}
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs sm:text-sm font-medium text-roast">
          <strong className="text-espresso">{activeCatMeta.label}:</strong> {activeCatMeta.description}
        </p>
        <span className="hidden sm:inline-block text-[11px] font-semibold text-taupe">
          Click any card&apos;s calculation toggle for numerator, denominator &amp; assumptions
        </span>
      </div>

      {/* Ratio Cards Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${selectedCompany.id}-${activeBundle.year}-${category}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: LUXE_EASE }}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start"
        >
          {categoryRatios.map((ratio, idx) => (
            <RatioCard key={ratio.id} ratio={ratio} index={idx} />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Interactive Multi-Year Trend Chart */}
      <ScrollReveal>
        <RatioTrendChart
          ratioSeries={ratioSeries}
          categoryId={category}
          categoryLabel={activeCatMeta.label}
        />
      </ScrollReveal>

      {/* Complete 17-Ratio Summary Matrix */}
      <ScrollReveal>
        <div className="rounded-3xl card-surface overflow-hidden">
          <div className="px-6 py-4 border-b border-sand/70 flex flex-wrap items-center justify-between gap-2 bg-ivory-200/50">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-espresso">
                  All 17 Ratios Summary Matrix · {activeBundle.year}
                </h3>
                <p className="text-xs text-taupe">
                  Click any row to spotlight its category tab above
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-ivory-200/60 border-b border-sand/70 text-[10.5px] font-bold uppercase tracking-[0.12em] text-taupe">
                  <th className="py-3 px-6">Ratio</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Value</th>
                  <th className="py-3 px-4 text-right">YoY Δ</th>
                  <th className="py-3 px-4">Basis</th>
                  <th className="py-3 px-6 text-right">Guideline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300/75 text-xs sm:text-sm">
                {activeBundle.ratios.map((r) => (
                  <motion.tr
                    key={r.id}
                    whileHover={{ backgroundColor: 'rgba(245, 238, 229, 0.65)' }}
                    onClick={() => {
                      setCategory(r.category);
                      window.scrollTo({ top: 180, behavior: 'smooth' });
                    }}
                    className="cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-6 font-bold text-espresso">{r.name}</td>
                    <td className="py-3 px-4 text-taupe capitalize">
                      {r.category === 'cashFlow' ? 'Cash Flow' : r.category}
                    </td>
                    <td
                      className={`py-3 px-4 text-right tabular-nums font-extrabold ${
                        r.status === 'ok'
                          ? 'text-espresso'
                          : r.status === 'missing'
                          ? 'text-ochre italic'
                          : 'text-taupe'
                      }`}
                    >
                      {r.formatted}
                    </td>
                    <td
                      className={`py-3 px-4 text-right tabular-nums font-bold ${
                        r.yoyDirection === 'none'
                          ? 'text-taupe'
                          : r.yoyFavorable
                          ? 'text-sage'
                          : 'text-terracotta'
                      }`}
                    >
                      {r.yoyFormatted}
                    </td>
                    <td className="py-3 px-4 text-xs text-taupe">
                      {r.basis === 'average'
                        ? 'Avg (Open+Close)'
                        : r.basis === 'closing-fallback'
                        ? 'Closing Fallback'
                        : r.basis === 'missing'
                        ? 'Missing'
                        : 'Point-in-Time'}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${matrixBadgeClass(
                          r.health
                        )}`}
                      >
                        {r.healthLabel}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </ScrollReveal>

      {/* Expandable Methodology & Assumptions Card */}
      <ScrollReveal>
        <div className="rounded-3xl card-surface overflow-hidden">
          <button
            type="button"
            onClick={() => setMethodologyOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-3 px-6 py-4 text-left hover:bg-ivory-200/45 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-xl bg-ivory-200 border border-sand flex items-center justify-center text-espresso-700">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-espresso">
                  Ratio Methodology, Assumptions &amp; Threshold Disclaimer
                </h3>
                <p className="text-xs text-taupe">
                  Quick Ratio formula, credit-sales proxy, average vs closing balance rules &amp; bank guardrail
                </p>
              </div>
            </div>
            <motion.span animate={{ rotate: methodologyOpen ? 180 : 0 }}>
              <ChevronDown className="h-4 w-4 text-taupe" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {methodologyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: LUXE_EASE }}
                className="overflow-hidden border-t border-ivory-300"
              >
                <ul className="px-6 py-4 space-y-2 text-xs text-roast list-disc pl-10 leading-relaxed">
                  {RATIO_METHODOLOGY_NOTES.map((note, i) => (
                    <li key={i}>{note}</li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </ScrollReveal>
    </div>
  );
}
