import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Sparkles } from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function CategoryHealthPulse({ bundle, categoryCount, industry }) {
  if (!bundle) return null;
  const { counts, ratios, isFinancialInst, year } = bundle;
  const total = ratios.length || 1;
  const healthPct = Math.round(((counts.healthy * 1 + counts.moderate * 0.6) / Math.max(1, counts.healthy + counts.moderate + counts.concerning)) * 100);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    counts.healthy + counts.moderate + counts.concerning > 0
      ? circumference - (healthPct / 100) * circumference
      : circumference;

  const segments = [
    { key: 'healthy', label: 'Healthy', count: counts.healthy, color: 'bg-[#73C197]' },
    { key: 'moderate', label: 'Moderate', count: counts.moderate, color: 'bg-[#F0C16B]' },
    { key: 'concerning', label: 'Concerning', count: counts.concerning, color: 'bg-[#EE8B7E]' },
    { key: 'unavailable', label: 'N/A / Missing', count: counts.unavailable + counts.notApplicable, color: 'bg-white/40' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: LUXE_EASE }}
      className="relative overflow-hidden rounded-3xl bg-copper-hero p-5 sm:p-6 text-ivory-50 shadow-copper"
    >
      {/* Drifting luminous ambient wave */}
      <motion.div
        animate={{ x: [0, 32, 0], y: [0, -14, 0], opacity: [0.16, 0.28, 0.16] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-copper-200 blur-3xl"
      />
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 600 180"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-20 130 C120 40, 220 175, 360 75 C460 15, 520 80, 620 20"
          stroke="#FFEAD6"
          strokeWidth="2.2"
        />
        <path
          d="M-20 155 C140 85, 250 185, 390 102 C480 48, 540 96, 620 50"
          stroke="#FFEAD6"
          strokeWidth="1.2"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          {/* Animated Ring */}
          <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84">
              <circle cx="42" cy="42" r={radius} stroke="rgba(255,250,242,0.22)" strokeWidth="7" fill="none" />
              <motion.circle
                cx="42"
                cy="42"
                r={radius}
                stroke="#FFFDFA"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 1.15, ease: LUXE_EASE }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold leading-none">
                {isFinancialInst ? (
                  'FI'
                ) : counts.healthy + counts.moderate + counts.concerning > 0 ? (
                  <AnimatedCounter value={healthPct} suffix="%" decimals={0} />
                ) : (
                  '—'
                )}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-copper-100 mt-0.5">
                {isFinancialInst ? 'Guardrail' : 'Score'}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider">
                <Sparkles className="h-3 w-3" />
                {ratios.length} Ratios · {year}
              </span>
              {isFinancialInst && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ivory-50 text-copper-800 px-2.5 py-0.5 text-[10.5px] font-bold">
                  <Building2 className="h-3 w-3" />
                  Bank / FI Thresholds Disabled
                </span>
              )}
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
              {isFinancialInst
                ? `Sector-Aware Ratio Analysis (${industry})`
                : `${counts.healthy} Healthy · ${counts.moderate} Moderate · ${counts.concerning} Concerning`}
            </h3>
            <p className="text-xs text-copper-100/95">
              {isFinancialInst
                ? 'Values are calculated directly from statements, while industrial corporate thresholds are suppressed.'
                : `${categoryCount} categories evaluated using illustrative general corporate guidelines.`}
            </p>
          </div>
        </div>

        {/* Animated multi-segment stacked distribution bar */}
        <div className="w-full lg:w-[320px] space-y-2.5">
          <div className="h-3 w-full rounded-full bg-white/18 overflow-hidden flex">
            {segments.map((seg, idx) => {
              const pct = (seg.count / total) * 100;
              if (pct <= 0) return null;
              return (
                <motion.div
                  key={seg.key}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.85, delay: 0.1 + idx * 0.08, ease: LUXE_EASE }}
                  className={`h-full ${seg.color}`}
                  title={`${seg.label}: ${seg.count}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-copper-100">
            {segments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${seg.color}`} />
                {seg.label} ({seg.count})
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
