import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { AnimatedProgressBar, LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function FinancialHealthPanel({ company, onExploreRisk }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (company.healthScore / 100) * circumference;

  const badgeTone = (status) => {
    if (status === 'Strong') return 'bg-sage-soft text-sage border-sage-border/70';
    if (status === 'Watch') return 'bg-ochre-soft text-ochre border-ochre-border/70';
    return 'bg-copper-50 text-copper-700 border-copper-200/70';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.22, ease: LUXE_EASE }}
      className="rounded-3xl card-surface p-5 sm:p-6 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-copper-50 border border-copper-200/70 text-copper-600">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-espresso">
              Financial Health
            </h2>
          </div>
          <button
            type="button"
            onClick={onExploreRisk}
            className="inline-flex items-center gap-1 text-xs font-bold text-copper-700 hover:text-copper-800 transition-colors"
          >
            Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Signature sculpted copper gradient card inspired by reference image */}
        <motion.div
          whileHover={{ scale: 1.015, y: -2 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          className="relative overflow-hidden rounded-2xl bg-copper-hero p-5 text-ivory-50 shadow-copper"
        >
          {/* Decorative flowing wave lines */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
            viewBox="0 0 360 170"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M-20 120 C60 60, 120 150, 210 85 C270 42, 315 65, 385 18"
              stroke="#FFEAD6"
              strokeWidth="2"
            />
            <path
              d="M-20 142 C70 82, 130 165, 225 102 C285 60, 325 85, 385 40"
              stroke="#FFEAD6"
              strokeWidth="1.2"
            />
            <path
              d="M-20 160 C80 104, 150 178, 240 122 C295 86, 338 106, 385 68"
              stroke="#FFEAD6"
              strokeWidth="0.9"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-white/18 backdrop-blur-sm border border-white/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ivory-50">
                Composite Rating
              </span>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                  {company.creditRating}
                </span>
                <span className="text-xs font-semibold text-copper-100">{company.outlook} Outlook</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-copper-100/95">{company.riskTier}</p>
            </div>

            {/* Radial score gauge */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="rgba(255, 250, 242, 0.22)"
                  strokeWidth="8"
                  fill="none"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#FFFDFA"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 1.2, ease: LUXE_EASE }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold leading-none">
                  <AnimatedCounter value={company.healthScore} decimals={0} duration={1.1} />
                </span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-copper-100 mt-0.5">
                  / 100
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-4 pt-3.5 border-t border-white/20 flex items-center justify-between text-[11px]">
            <div>
              <span className="text-copper-100/85">Altman Z-Score</span>
              <span className="ml-2 font-bold text-ivory-50 tabular-nums">{company.altmanZ}</span>
            </div>
            <div>
              <span className="text-copper-100/85">Est. 1Y PD</span>
              <span className="ml-2 font-bold text-ivory-50 tabular-nums">{company.pdEstimate}</span>
            </div>
          </div>
        </motion.div>

        {/* Breakdown progress rows */}
        <div className="mt-5 space-y-4">
          {company.healthBreakdown.map((item, idx) => (
            <div key={item.label} className="group">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="min-w-0">
                  <span className="text-[13px] font-bold text-espresso group-hover:text-copper-700 transition-colors">
                    {item.label}
                  </span>
                  <span className="ml-2 text-xs text-taupe hidden sm:inline">({item.note})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold text-espresso tabular-nums">
                    {item.value}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeTone(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
              <AnimatedProgressBar
                value={item.score}
                delay={0.18 + idx * 0.08}
                heightClass="h-2"
                barClassName={
                  item.status === 'Watch'
                    ? 'bg-gradient-to-r from-[#E0A74F] to-[#B47619]'
                    : 'bg-copper-bar'
                }
              />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

