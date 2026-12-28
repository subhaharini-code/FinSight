import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronDown,
  DollarSign,
  Droplets,
  Landmark,
  Layers,
  Scale,
} from 'lucide-react';
import { AnimatedProgressBar, LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { BAND_COLORS } from './RiskScoreGauge.jsx';

const DIM_ICONS = {
  liquidity: Droplets,
  profitability: DollarSign,
  leverage: Scale,
  debtServicing: Landmark,
  cashFlow: Activity,
};

export function RiskDimensionBreakdown({ categories = [] }) {
  const [expandedId, setExpandedId] = useState(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
            <Layers className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-espresso">Category-Wise Risk Breakdown</h3>
            <p className="text-xs text-taupe">
              Weighted dimensions summing to 100% — click any card to trace underlying Phase 4 ratios
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {categories.map((cat, idx) => {
          const Icon = DIM_ICONS[cat.id] || Scale;
          const palette = BAND_COLORS[cat.classification?.id] || BAND_COLORS.insufficient;
          const isExpanded = expandedId === cat.id;

          return (
            <motion.div
              key={cat.id}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: idx * 0.06, ease: LUXE_EASE }}
              whileHover={{ y: -3 }}
              className="rounded-3xl card-surface overflow-hidden hover:border-copper-300 transition-colors"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : cat.id)}
                className="w-full p-5 text-left"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.bg} ${palette.text}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-espresso truncate">{cat.label}</h4>
                        <span className="rounded-md bg-ivory-200 border border-sand px-1.5 py-0.5 text-[10px] font-bold text-espresso-700">
                          {cat.weightPct}% Wt
                        </span>
                      </div>
                      <p className="text-xs text-taupe truncate mt-0.5">{cat.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${palette.bg} ${palette.text}`}
                    >
                      {cat.score !== null ? `${cat.score}/100` : 'No Data'}
                    </span>
                    <motion.span animate={{ rotate: isExpanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
                      <ChevronDown className="h-4 w-4 text-taupe" />
                    </motion.span>
                  </div>
                </div>

                {/* Progress Bar + Weighted Contribution */}
                <div className="mt-4 space-y-2">
                  <AnimatedProgressBar
                    value={cat.score ?? 0}
                    max={100}
                    heightClass="h-2.5"
                    delay={0.12 + idx * 0.06}
                    barClassName={
                      cat.classification?.id === 'low'
                        ? 'bg-gradient-to-r from-[#5EA881] to-[#2F6F4E]'
                        : cat.classification?.id === 'moderate'
                        ? 'bg-gradient-to-r from-[#E4AC54] to-[#B47619]'
                        : cat.classification?.id === 'elevated'
                        ? 'bg-copper-bar'
                        : cat.score === null
                        ? 'bg-sand-dark'
                        : 'bg-gradient-to-r from-[#DF7565] to-[#8F241B]'
                    }
                  />

                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className={palette.text}>{cat.classification?.label}</span>
                    <span className="text-taupe tabular-nums">
                      Contribution:{' '}
                      <strong className="text-espresso">
                        {cat.contribution !== null ? `+${cat.contribution.toFixed(1)} pts` : '—'}
                      </strong>
                    </span>
                  </div>
                </div>
              </button>

              {/* Expandable Ratio Traceability Drawer */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: LUXE_EASE }}
                    className="overflow-hidden border-t border-ivory-300 bg-ivory-200/45"
                  >
                    <div className="p-4 space-y-2.5">
                      {cat.metrics.map((m) => (
                        <div
                          key={m.ratioId}
                          className="rounded-xl bg-ivory-50 border border-sand/80 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-espresso">{m.name}</span>
                              <span className="rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-semibold text-taupe">
                                {Math.round(m.weightInCategory * 100)}% cat. wt
                              </span>
                            </div>
                            <p className="text-[11px] text-taupe mt-0.5 leading-snug">
                              {m.explanation}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-extrabold text-espresso tabular-nums">{m.formatted}</p>
                            <p
                              className={`text-[10.5px] font-bold tabular-nums ${
                                m.riskScore === null
                                  ? 'text-ochre'
                                  : m.riskScore <= 28
                                  ? 'text-sage'
                                  : m.riskScore >= 55
                                  ? 'text-terracotta'
                                  : 'text-copper-700'
                              }`}
                            >
                              {m.riskScore !== null ? `Risk: ${m.riskScore}` : 'Unscored'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
