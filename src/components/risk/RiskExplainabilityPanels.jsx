import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Info,
  Lightbulb,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { RISK_DIMENSIONS, RISK_METHODOLOGY_NOTES } from '../../utils/creditRiskEngine.js';

export function RiskAlertsPanel({ alerts = [] }) {
  const toneFor = (sev) => {
    if (sev === 'critical' || sev === 'high') {
      return { wrap: 'bg-terracotta-soft border-terracotta-border text-terracotta', icon: ShieldAlert };
    }
    if (sev === 'warning') {
      return { wrap: 'bg-ochre-soft border-ochre-border text-ochre', icon: AlertTriangle };
    }
    if (sev === 'info') {
      return { wrap: 'bg-copper-50 border-copper-200 text-copper-700', icon: Info };
    }
    return { wrap: 'bg-sage-soft border-sage-border text-sage', icon: CheckCircle2 };
  };

  return (
    <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-3.5">
      <div className="flex items-center gap-2">
        <span className="h-8 w-8 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
          <ShieldAlert className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-base font-bold text-espresso">Key Risk Alerts</h3>
          <p className="text-xs text-taupe">Rule-triggered warnings &amp; data coverage notices</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {alerts.map((alert, idx) => {
          const style = toneFor(alert.severity);
          const Icon = style.icon;
          return (
            <motion.div
              key={`${alert.title}-${idx}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.3, ease: LUXE_EASE }}
              className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${style.wrap}`}
            >
              <Icon className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold">{alert.title}</p>
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{alert.detail}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function IndicatorsSplitPanel({ positiveIndicators = [], negativeIndicators = [] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Positive */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="rounded-3xl card-surface p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-sage-soft border border-sage-border flex items-center justify-center text-sage">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-espresso">Positive Indicators</h3>
            <p className="text-xs text-taupe">Lowest-risk ratios anchoring credit strength</p>
          </div>
        </div>

        {positiveIndicators.length === 0 ? (
          <p className="text-xs text-taupe italic py-3">
            No indicators scored ≤ 30 (Low–Moderate strength band) for this period.
          </p>
        ) : (
          <div className="space-y-2">
            {positiveIndicators.map((ind) => (
              <motion.div
                key={ind.ratioId}
                whileHover={{ x: 3 }}
                className="flex items-center justify-between gap-3 rounded-xl bg-sage-soft/55 border border-sage-border/70 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-espresso truncate">{ind.name}</p>
                  <p className="text-[11px] text-sage font-medium truncate">{ind.categoryLabel}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-espresso tabular-nums">{ind.formatted}</p>
                  <p className="text-[10px] font-bold text-sage tabular-nums">Risk {ind.riskScore}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Negative */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.45, delay: 0.06, ease: LUXE_EASE }}
        className="rounded-3xl card-surface p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-terracotta-soft border border-terracotta-border flex items-center justify-center text-terracotta">
            <TrendingDown className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-espresso">Negative Risk Factors</h3>
            <p className="text-xs text-taupe">Ratios contributing elevated or high risk pressure</p>
          </div>
        </div>

        {negativeIndicators.length === 0 ? (
          <p className="text-xs text-sage font-semibold py-3">
            No elevated risk indicators (risk score ≥ 48) detected in this period.
          </p>
        ) : (
          <div className="space-y-2">
            {negativeIndicators.map((ind) => (
              <motion.div
                key={ind.ratioId}
                whileHover={{ x: 3 }}
                className="flex items-center justify-between gap-3 rounded-xl bg-terracotta-soft/55 border border-terracotta-border/70 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-espresso truncate">{ind.name}</p>
                  <p className="text-[11px] text-terracotta font-medium truncate">{ind.categoryLabel}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-espresso tabular-nums">{ind.formatted}</p>
                  <p className="text-[10px] font-bold text-terracotta tabular-nums">Risk {ind.riskScore}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export function RecommendationsPanel({ recommendations = [] }) {
  if (recommendations.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.45, ease: LUXE_EASE }}
      className="rounded-3xl card-surface p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-8 w-8 rounded-xl bg-copper-hero text-ivory-50 flex items-center justify-center shadow-soft">
          <Lightbulb className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-base font-bold text-espresso">Recommended Areas for Improvement</h3>
          <p className="text-xs text-taupe">Actionable levers tied directly to your weakest dimensions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recommendations.map((rec, idx) => (
          <motion.div
            key={rec.dimensionId}
            whileHover={{ y: -3 }}
            transition={{ delay: idx * 0.04 }}
            className="rounded-2xl bg-ivory-200/70 border border-sand p-4 flex flex-col justify-between space-y-2.5"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-copper-700">
                  {rec.dimensionLabel}
                </span>
                <span className="rounded-full bg-ivory-50 border border-sand px-2 py-0.5 text-[10px] font-bold text-espresso-700">
                  {rec.priority}
                </span>
              </div>
              <h4 className="text-sm font-bold text-espresso">{rec.title}</h4>
              <p className="text-xs text-roast mt-1.5 leading-relaxed">{rec.action}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

export function RiskMethodologyAccordion() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-3xl card-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-6 py-4 text-left hover:bg-ivory-200/45 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-xl bg-ivory-200 border border-sand flex items-center justify-center text-espresso-700">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-espresso">
              Scoring Methodology, Dimension Weights &amp; Educational Disclaimer
            </h3>
            <p className="text-xs text-taupe">
              Transparent piecewise-linear formulas, 0–100 bands, missing-data policy &amp; weight table
            </p>
          </div>
        </div>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown className="h-4 w-4 text-taupe" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
            className="overflow-hidden border-t border-ivory-300"
          >
            <div className="p-6 space-y-5">
              <div className="overflow-x-auto rounded-2xl border border-sand">
                <table className="w-full text-left border-collapse text-xs min-w-[560px]">
                  <thead>
                    <tr className="bg-ivory-200/75 text-[10.5px] font-bold uppercase tracking-wider text-taupe border-b border-sand">
                      <th className="py-2.5 px-4">Risk Dimension</th>
                      <th className="py-2.5 px-4 text-right">Weight</th>
                      <th className="py-2.5 px-4">Underlying Phase 4 Ratios</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300">
                    {RISK_DIMENSIONS.map((d) => (
                      <tr key={d.id} className="bg-ivory-50">
                        <td className="py-2.5 px-4 font-bold text-espresso">{d.label}</td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-copper-700 tabular-nums">
                          {Math.round(d.weight * 100)}%
                        </td>
                        <td className="py-2.5 px-4 text-roast">
                          {d.metrics.map((m) => `${m.ratioId} (${Math.round(m.weight * 100)}%)`).join(' · ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="space-y-2 text-xs text-roast list-disc pl-6 leading-relaxed">
                {RISK_METHODOLOGY_NOTES.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
