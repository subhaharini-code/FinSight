import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  AnimatedProgressBar,
  LUXE_EASE,
} from '../components/common/MotionPrimitives.jsx';

export function ScenarioSimulatorPage({ companies, selectedCompany, onSelectCompany }) {
  const [revGrowth, setRevGrowth] = useState(0); // -25% to +25%
  const [marginShift, setMarginShift] = useState(0); // -5% to +5%
  const [rateShock, setRateShock] = useState(0); // 0 to +300 bps

  if (!selectedCompany || !selectedCompany.hasFinancials) {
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
        <div className="rounded-3xl card-surface p-10 text-center space-y-2">
          <h3 className="text-base font-bold text-espresso">Scenario Simulator requires financial data</h3>
          <p className="text-sm text-taupe">
            Select a company with at least one financial year recorded to run interactive stress tests.
          </p>
        </div>
      </div>
    );
  }

  const baseRev = selectedCompany.kpis.revenue.value;
  const baseProfit = selectedCompany.kpis.netProfit.value;
  const baseMargin = (baseProfit / baseRev) * 100;
  const baseDE = selectedCompany.kpis.debtToEquity.value;

  const projRev = baseRev * (1 + revGrowth / 100);
  const interestDrag = projRev * (baseDE * 0.014) * (rateShock / 100);
  const projMargin = Math.max(1.2, baseMargin + marginShift);
  const projProfit = Math.max(0.5, projRev * (projMargin / 100) - interestDrag);
  const scoreDelta = Math.round(revGrowth * 0.35 + marginShift * 2.4 - rateShock * 0.032);
  const projScore = Math.max(32, Math.min(98, selectedCompany.healthScore + scoreDelta));

  const impliedRating =
    projScore >= 88
      ? 'AA'
      : projScore >= 80
      ? 'AA-'
      : projScore >= 72
      ? 'A+'
      : projScore >= 64
      ? 'BBB+'
      : 'BBB-';

  const reset = () => {
    setRevGrowth(0);
    setMarginShift(0);
    setRateShock(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <DemoDataBadge label="Phase 1 Interactive What-If Sandbox" />
          <p className="text-sm text-taupe mt-2">
            Client-side sensitivity illustration for{' '}
            <strong className="text-espresso">{selectedCompany.shortName}</strong>. No backend
            calls or external forecasting engines.
          </p>
        </div>
        <CompanySelector
          companies={companies}
          selectedCompany={selectedCompany}
          onSelect={onSelectCompany}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sliders panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: LUXE_EASE }}
          className="lg:col-span-7 rounded-3xl card-surface p-6 space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center text-copper-600">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-espresso">Stress Parameters</h2>
                <p className="text-xs text-taupe">Adjust drivers to preview credit sensitivity</p>
              </div>
            </div>
            <ActionButton variant="secondary" onClick={reset} className="text-xs py-1.5 px-3">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </ActionButton>
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-espresso">Revenue Growth Shock</label>
                <span className="rounded-lg bg-copper-50 border border-copper-200 px-2.5 py-0.5 text-xs font-bold text-copper-800 tabular-nums">
                  {revGrowth > 0 ? `+${revGrowth}%` : `${revGrowth}%`}
                </span>
              </div>
              <input
                type="range"
                min="-25"
                max="25"
                step="1"
                value={revGrowth}
                onChange={(e) => setRevGrowth(Number(e.target.value))}
                className="w-full finsight-slider"
              />
              <div className="flex justify-between text-[11px] text-taupe mt-1">
                <span>-25% Severe</span>
                <span>Baseline</span>
                <span>+25% Upside</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-espresso">Net Margin Shift</label>
                <span className="rounded-lg bg-copper-50 border border-copper-200 px-2.5 py-0.5 text-xs font-bold text-copper-800 tabular-nums">
                  {marginShift > 0 ? `+${marginShift.toFixed(1)}%` : `${marginShift.toFixed(1)}%`}
                </span>
              </div>
              <input
                type="range"
                min="-5"
                max="5"
                step="0.5"
                value={marginShift}
                onChange={(e) => setMarginShift(Number(e.target.value))}
                className="w-full finsight-slider"
              />
              <div className="flex justify-between text-[11px] text-taupe mt-1">
                <span>-500 bps</span>
                <span>Baseline</span>
                <span>+500 bps</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-espresso">Interest Rate Hike</label>
                <span className="rounded-lg bg-copper-50 border border-copper-200 px-2.5 py-0.5 text-xs font-bold text-copper-800 tabular-nums">
                  +{rateShock} bps
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="300"
                step="25"
                value={rateShock}
                onChange={(e) => setRateShock(Number(e.target.value))}
                className="w-full finsight-slider"
              />
              <div className="flex justify-between text-[11px] text-taupe mt-1">
                <span>0 bps</span>
                <span>+150 bps</span>
                <span>+300 bps Shock</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-ivory-200/70 border border-sand/60 p-4 flex flex-wrap gap-2">
            <span className="text-xs font-bold text-taupe mr-1 self-center">Quick Presets:</span>
            <button
              type="button"
              onClick={() => {
                setRevGrowth(10);
                setMarginShift(1.5);
                setRateShock(0);
              }}
              className="rounded-lg bg-ivory-50 border border-sand px-3 py-1.5 text-xs font-semibold text-espresso hover:border-copper-300 transition-colors"
            >
              Bull Case
            </button>
            <button
              type="button"
              onClick={() => {
                setRevGrowth(-12);
                setMarginShift(-2.0);
                setRateShock(150);
              }}
              className="rounded-lg bg-ivory-50 border border-sand px-3 py-1.5 text-xs font-semibold text-espresso hover:border-copper-300 transition-colors"
            >
              Mild Downturn
            </button>
            <button
              type="button"
              onClick={() => {
                setRevGrowth(-20);
                setMarginShift(-3.5);
                setRateShock(250);
              }}
              className="rounded-lg bg-ivory-50 border border-sand px-3 py-1.5 text-xs font-semibold text-terracotta hover:border-terracotta-border transition-colors"
            >
              Severe Macro Shock
            </button>
          </div>
        </motion.div>

        {/* Output summary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: LUXE_EASE }}
          className="lg:col-span-5 rounded-3xl bg-copper-hero p-6 text-ivory-50 shadow-copper space-y-5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-copper-100">
              <TrendingUp className="h-3.5 w-3.5" />
              Simulated Impact
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
              Illustrative
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/12 border border-white/18 p-4">
              <p className="text-[11px] text-copper-100">Projected Revenue</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">₹{projRev.toFixed(1)} Cr</p>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/18 p-4">
              <p className="text-[11px] text-copper-100">Projected Profit</p>
              <p className="text-2xl font-extrabold tabular-nums mt-1">
                ₹{projProfit.toFixed(1)} Cr
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/12 border border-white/18 p-4 space-y-3">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] text-copper-100">Simulated Health Score</p>
                <p className="text-3xl font-extrabold tabular-nums">{projScore} / 100</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-copper-100">Implied Band</p>
                <p className="font-display text-3xl font-bold">{impliedRating}</p>
              </div>
            </div>
            <AnimatedProgressBar
              value={projScore}
              trackClassName="bg-white/20"
              barClassName="bg-ivory-50"
              heightClass="h-2.5"
            />
            <p className="text-[11px] text-copper-100/90">
              Change vs baseline:{' '}
              <strong className="text-ivory-50">
                {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} pts
              </strong>{' '}
              (from {selectedCompany.healthScore})
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

