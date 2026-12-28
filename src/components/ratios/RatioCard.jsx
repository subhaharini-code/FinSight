import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Info,
  Minus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { RatioGaugeRing } from './RatioGaugeRing.jsx';
import { formatCr } from '../../utils/threeStatements.js';

const HEALTH_STYLE = {
  healthy: {
    badge: 'bg-sage-soft text-sage border-sage-border',
    bar: 'bg-gradient-to-r from-[#5EA881] to-[#2F6F4E]',
    icon: CheckCircle2,
  },
  moderate: {
    badge: 'bg-ochre-soft text-ochre border-ochre-border',
    bar: 'bg-gradient-to-r from-[#E4AC54] to-[#B47619]',
    icon: AlertTriangle,
  },
  concerning: {
    badge: 'bg-terracotta-soft text-terracotta border-terracotta-border',
    bar: 'bg-gradient-to-r from-[#DF7565] to-[#B13D2E]',
    icon: ShieldAlert,
  },
  'not-applicable': {
    badge: 'bg-copper-50 text-copper-700 border-copper-200',
    bar: 'bg-copper-bar',
    icon: Info,
  },
  unavailable: {
    badge: 'bg-ivory-200 text-taupe border-sand',
    bar: 'bg-sand-dark',
    icon: AlertTriangle,
  },
};

export function RatioCard({ ratio, index = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const style = HEALTH_STYLE[ratio.health] || HEALTH_STYLE.unavailable;
  const StatusIcon = style.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay: index * 0.055, ease: LUXE_EASE }}
      whileHover={{ y: -5, transition: { duration: 0.22 } }}
      className="group relative overflow-hidden rounded-3xl card-surface hover:border-copper-300 hover:shadow-card-hover transition-all flex flex-col justify-between"
    >
      {/* Diagonal luminous shimmer sweep on hover */}
      <motion.div
        className="pointer-events-none absolute -inset-y-8 -left-24 w-24 rotate-12 bg-gradient-to-r from-transparent via-copper-100/45 to-transparent opacity-0 group-hover:opacity-100 group-hover:translate-x-[520px] transition-all duration-700 ease-out"
        aria-hidden="true"
      />

      {/* Top accent stripe */}
      <div className={`h-1 w-full ${style.bar}`} />

      <div className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col">
        {/* Header: Title + Health Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-espresso group-hover:text-copper-800 transition-colors leading-snug">
              {ratio.name}
            </h3>
            <p className="mt-0.5 text-[11px] font-semibold text-taupe font-mono tracking-tight">
              {ratio.formulaShort}
            </p>
          </div>

          <motion.span
            whileHover={{ scale: 1.05 }}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${style.badge}`}
          >
            <StatusIcon className="h-3 w-3" />
            {ratio.healthLabel}
          </motion.span>
        </div>

        {/* Center: Value Counter + Semicircular Animated Gauge Dial */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            {ratio.status === 'ok' ? (
              <div className="text-[32px] sm:text-[34px] font-extrabold tracking-tight text-espresso leading-none">
                <AnimatedCounter
                  value={ratio.value}
                  suffix={ratio.unit}
                  decimals={ratio.decimals}
                  duration={0.95 + index * 0.05}
                />
              </div>
            ) : ratio.status === 'zero-denominator' ? (
              <div className="text-2xl font-extrabold text-taupe leading-none">
                N/A
                <span className="ml-2 text-[11px] font-semibold text-terracotta">Zero denom.</span>
              </div>
            ) : (
              <span className="inline-flex items-center rounded-lg border border-dashed border-ochre-border bg-ochre-soft px-2.5 py-1 text-sm font-bold text-ochre">
                Missing Data
              </span>
            )}

            {/* YoY Chip */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {ratio.yoyDirection !== 'none' ? (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    ratio.yoyFavorable
                      ? 'bg-sage-soft text-sage'
                      : 'bg-terracotta-soft text-terracotta'
                  }`}
                >
                  {ratio.yoyDirection === 'up' ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : ratio.yoyDirection === 'down' ? (
                    <ArrowDownRight className="h-3 w-3" />
                  ) : (
                    <Minus className="h-3 w-3" />
                  )}
                  {ratio.yoyFormatted} YoY
                </span>
              ) : (
                <span className="text-[11px] font-medium text-taupe">No prior FY YoY</span>
              )}

              {ratio.basis === 'average' && (
                <span
                  title={ratio.basisNote}
                  className="inline-flex items-center gap-1 rounded-full bg-copper-50 border border-copper-200/80 px-2 py-0.5 text-[10px] font-bold text-copper-700"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  Avg Bal.
                </span>
              )}
              {ratio.basis === 'closing-fallback' && (
                <span
                  title={ratio.basisNote}
                  className="inline-flex items-center rounded-full bg-ochre-soft border border-ochre-border/80 px-2 py-0.5 text-[10px] font-bold text-ochre"
                >
                  Closing Fallback
                </span>
              )}
            </div>
          </div>

          <RatioGaugeRing health={ratio.health} ratioId={`${ratio.id}-${index}`} size={86} />
        </div>

        {/* Interpretation line */}
        <p className="mt-4 text-xs text-roast leading-relaxed line-clamp-2">
          {ratio.interpretation}
        </p>

        {/* Expandable Calculation Breakdown Toggle */}
        <div className="mt-4 pt-3 border-t border-ivory-300/80">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-full flex items-center justify-between text-[11.5px] font-bold text-copper-700 hover:text-copper-800 transition-colors"
          >
            <span>{expanded ? 'Hide calculation details' : 'How is this calculated?'}</span>
            <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: LUXE_EASE }}
                className="overflow-hidden"
              >
                <div className="mt-3 space-y-2.5 rounded-2xl bg-ivory-200/75 border border-sand/70 p-3.5 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                      Formula
                    </p>
                    <p className="font-semibold text-espresso mt-0.5">{ratio.formula}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sand/60">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                        Numerator
                      </p>
                      <p className="font-bold text-espresso tabular-nums mt-0.5">
                        {ratio.numerator !== null ? `₹${formatCr(ratio.numerator)} Cr` : 'Missing'}
                      </p>
                      <p className="text-[10px] text-taupe truncate">{ratio.numeratorLabel}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                        Denominator
                      </p>
                      <p className="font-bold text-espresso tabular-nums mt-0.5">
                        {ratio.denominator !== null ? `₹${formatCr(ratio.denominator)} Cr` : 'Missing'}
                      </p>
                      <p className="text-[10px] text-taupe truncate">{ratio.denominatorLabel}</p>
                    </div>
                  </div>

                  {ratio.basisNote && (
                    <p className="text-[11px] font-medium text-copper-800 bg-copper-50 border border-copper-200/60 rounded-lg px-2.5 py-1.5">
                      {ratio.basisNote}
                    </p>
                  )}

                  {ratio.assumption && (
                    <p className="text-[11px] text-roast italic">
                      <strong>Assumption:</strong> {ratio.assumption}
                    </p>
                  )}

                  {ratio.status !== 'ok' && (
                    <p className="text-[11px] font-semibold text-terracotta bg-terracotta-soft border border-terracotta-border rounded-lg px-2.5 py-1.5">
                      {ratio.statusMessage}
                    </p>
                  )}

                  {ratio.thresholdLabel && (
                    <p className="text-[10.5px] text-taupe pt-1 border-t border-sand/60">
                      {ratio.thresholdLabel}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
