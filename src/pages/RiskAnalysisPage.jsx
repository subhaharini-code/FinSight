import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ShieldAlert, Sparkles } from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LUXE_EASE, ScrollReveal } from '../components/common/MotionPrimitives.jsx';
import { RiskScoreGauge } from '../components/risk/RiskScoreGauge.jsx';
import { RiskDimensionBreakdown } from '../components/risk/RiskDimensionBreakdown.jsx';
import { RiskTrendCharts } from '../components/risk/RiskTrendCharts.jsx';
import {
  IndicatorsSplitPanel,
  RecommendationsPanel,
  RiskAlertsPanel,
  RiskMethodologyAccordion,
} from '../components/risk/RiskExplainabilityPanels.jsx';

export function RiskAnalysisPage({ companies, selectedCompany, onSelectCompany }) {
  const [selectedYear, setSelectedYear] = useState('');

  const riskSeries = selectedCompany?.creditRiskEngine;
  const years = riskSeries?.years || [];

  useEffect(() => {
    if (years.length > 0 && !years.includes(selectedYear)) {
      setSelectedYear(years[years.length - 1]);
    } else if (years.length === 0) {
      setSelectedYear('');
    }
  }, [selectedCompany?.id, years.join('|'), selectedYear]);

  const activeAssessment = useMemo(() => {
    if (!riskSeries || riskSeries.byYear.length === 0) return null;
    return (
      riskSeries.byYear.find((b) => b.year === selectedYear) ||
      riskSeries.byYear[riskSeries.byYear.length - 1]
    );
  }, [riskSeries, selectedYear]);

  if (!selectedCompany || !selectedCompany.hasFinancials || !activeAssessment) {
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
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-espresso">No credit risk score available yet</h3>
          <p className="text-sm text-taupe max-w-md mx-auto">
            Add annual financial statement records to generate a deterministic credit risk score, category contributions, alerts, and trend charts.
          </p>
        </motion.div>
      </div>
    );
  }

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
                  ? 'Educational Risk Score · Illustrative Data'
                  : 'Educational Risk Score · Live Statements'
              }
            />
            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
              <Sparkles className="h-3 w-3 text-copper-600" />
              Phase 5 · Rule-Based Scoring
            </span>
          </div>
          <p className="text-sm text-taupe">
            Traceable 0–100 credit risk diagnostics for{' '}
            <strong className="text-espresso">{selectedCompany.name}</strong> (higher score = higher risk).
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

      {/* Financial Year Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-taupe mr-1">
            <Calendar className="h-3.5 w-3.5 text-copper-600" />
            Assessment Year:
          </span>
          {years.map((yr) => {
            const isSelected = yr === activeAssessment.year;
            return (
              <motion.button
                key={yr}
                type="button"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedYear(yr)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold border transition-all ${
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

        <span className="text-[11px] font-semibold text-taupe">
          Weighted across 5 dimensions · 100% deterministic
        </span>
      </div>

      {/* Hero Animated Risk Gauge */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${selectedCompany.id}-${activeAssessment.year}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: LUXE_EASE }}
          className="space-y-6"
        >
          <RiskScoreGauge assessment={activeAssessment} />

          {/* Key Risk Alerts */}
          <RiskAlertsPanel alerts={activeAssessment.alerts} />

          {/* Category-Wise Weighted Risk Breakdown */}
          <RiskDimensionBreakdown categories={activeAssessment.categories} />

          {/* Positive vs Negative Indicators */}
          <IndicatorsSplitPanel
            positiveIndicators={activeAssessment.positiveIndicators}
            negativeIndicators={activeAssessment.negativeIndicators}
          />
        </motion.div>
      </AnimatePresence>

      {/* Historical Risk Trend + Category Comparison (Radar / Bars) */}
      <RiskTrendCharts riskSeries={riskSeries} />

      {/* Targeted Improvement Recommendations */}
      <RecommendationsPanel recommendations={activeAssessment.recommendations} />

      {/* Detailed Scoring Methodology & Educational Disclaimer */}
      <ScrollReveal>
        <RiskMethodologyAccordion />
      </ScrollReveal>
    </div>
  );
}
