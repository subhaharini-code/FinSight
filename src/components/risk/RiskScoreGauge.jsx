import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export const BAND_COLORS = {
  low: { main: '#2F6F4E', soft: '#EBF4EE', border: '#C8E0D1', text: 'text-sage', bg: 'bg-sage-soft border-sage-border' },
  moderate: { main: '#B47619', soft: '#FCF3E2', border: '#EED4A5', text: 'text-ochre', bg: 'bg-ochre-soft border-ochre-border' },
  elevated: { main: '#C2632F', soft: '#FDF3EC', border: '#F1C19F', text: 'text-copper-700', bg: 'bg-copper-50 border-copper-200' },
  high: { main: '#B8442C', soft: '#FAECE9', border: '#E8C5BE', text: 'text-terracotta', bg: 'bg-terracotta-soft border-terracotta-border' },
  critical: { main: '#8F241B', soft: '#F8DFDD', border: '#DFB0AC', text: 'text-[#8F241B]', bg: 'bg-[#F8DFDD] border-[#DFB0AC]' },
  insufficient: { main: '#A89182', soft: '#F2EAE0', border: '#E4D6C5', text: 'text-taupe', bg: 'bg-ivory-200 border-sand' },
};

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
}

export function RiskScoreGauge({ assessment }) {
  if (!assessment) return null;
  const { overallScore, classification, coveragePct, partialCoverage, year } = assessment;
  const palette = BAND_COLORS[classification?.id] || BAND_COLORS.insufficient;
  const hasScore = overallScore !== null && overallScore !== undefined;

  // Sweep from -120° (score 0 = Low Risk) to +120° (score 100 = Critical Risk)
  const startDeg = -120;
  const sweepDeg = 240;
  const needleAngle = hasScore ? startDeg + (overallScore / 100) * sweepDeg : startDeg;

  const segments = [
    { id: 'low', from: 0, to: 20, color: '#2F6F4E' },
    { id: 'moderate', from: 20, to: 40, color: '#C78A29' },
    { id: 'elevated', from: 40, to: 60, color: '#C86428' },
    { id: 'high', from: 60, to: 80, color: '#B8442C' },
    { id: 'critical', from: 80, to: 100, color: '#8F241B' },
  ];

  const Icon =
    classification?.id === 'low'
      ? ShieldCheck
      : classification?.id === 'high' || classification?.id === 'critical'
      ? ShieldAlert
      : AlertTriangle;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: LUXE_EASE }}
      className="relative overflow-hidden rounded-3xl card-surface p-6 sm:p-7"
    >
      {/* Subtle animated ambient corner glow */}
      <motion.div
        animate={{ scale: [1, 1.16, 1], opacity: [0.22, 0.36, 0.22] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full blur-3xl"
        style={{ backgroundColor: palette.main }}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Large 240° Animated SVG Risk Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[300px] aspect-[1.25/1] flex items-center justify-center">
            <svg viewBox="0 0 260 210" className="w-full h-full overflow-visible" aria-hidden="true">
              {/* Soft outer decorative ring */}
              <path
                d={describeArc(130, 130, 108, startDeg, startDeg + sweepDeg)}
                fill="none"
                stroke="#EFE5D8"
                strokeWidth="2"
                strokeDasharray="4 6"
              />

              {/* 5 Colored Risk Zone Arcs */}
              {segments.map((seg, i) => {
                const a1 = startDeg + (seg.from / 100) * sweepDeg + 1.8;
                const a2 = startDeg + (seg.to / 100) * sweepDeg - 1.8;
                return (
                  <motion.path
                    key={seg.id}
                    d={describeArc(130, 130, 92, a1, a2)}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={classification?.id === seg.id ? 17 : 13}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0.2 }}
                    animate={{ pathLength: 1, opacity: classification?.id === seg.id ? 1 : 0.42 }}
                    transition={{ duration: 0.75, delay: i * 0.08, ease: LUXE_EASE }}
                  />
                );
              })}

              {/* Tick labels 0 / 50 / 100 */}
              <text x="36" y="182" fill="#876D5D" fontSize="11" fontWeight="700" textAnchor="middle">
                0
              </text>
              <text x="130" y="22" fill="#876D5D" fontSize="11" fontWeight="700" textAnchor="middle">
                50
              </text>
              <text x="224" y="182" fill="#876D5D" fontSize="11" fontWeight="700" textAnchor="middle">
                100
              </text>

              {/* Sweeping spring needle */}
              {hasScore && (
                <motion.g
                  style={{ originX: '130px', originY: '130px' }}
                  initial={{ rotate: startDeg }}
                  animate={{ rotate: needleAngle }}
                  transition={{ type: 'spring', stiffness: 75, damping: 13, delay: 0.2 }}
                >
                  <line
                    x1="130"
                    y1="130"
                    x2="130"
                    y2="52"
                    stroke="#2B1B12"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx="130" cy="52" r="5" fill={palette.main} stroke="#FFFDFA" strokeWidth="2" />
                </motion.g>
              )}

              {/* Center hub */}
              <circle cx="130" cy="130" r="11" fill="#2B1B12" stroke="#FFFDFA" strokeWidth="3.5" />
            </svg>

            {/* Centered Score Readout */}
            <div className="absolute bottom-2 inset-x-0 flex flex-col items-center text-center pointer-events-none">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-taupe">
                Risk Score · Higher = Riskier
              </span>
              <div className="text-4xl sm:text-[42px] font-extrabold tracking-tight text-espresso leading-none mt-1">
                {hasScore ? (
                  <AnimatedCounter value={overallScore} decimals={0} duration={1.15} />
                ) : (
                  <span className="text-taupe text-3xl">—</span>
                )}
                {hasScore && <span className="text-lg font-bold text-taupe ml-1">/100</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Classification Badge, Coverage & Band Scale */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <motion.span
              key={classification?.id}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-extrabold ${palette.bg} ${palette.text}`}
            >
              <Icon className="h-4 w-4" />
              {classification?.label}
            </motion.span>

            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-3 py-1 text-xs font-bold text-espresso-700">
              <Sparkles className="h-3 w-3 text-copper-600" />
              {year} · {coveragePct}% Weight Coverage
            </span>

            {partialCoverage && (
              <span className="rounded-full bg-ochre-soft border border-ochre-border px-2.5 py-1 text-[11px] font-bold text-ochre">
                Partial Coverage (Renormalized)
              </span>
            )}
          </div>

          <p className="text-sm sm:text-[15px] text-roast leading-relaxed">
            {classification?.summary}
          </p>

          {/* 5-Band Reference Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: 'low', label: 'Low', range: '0–20' },
              { id: 'moderate', label: 'Moderate', range: '21–40' },
              { id: 'elevated', label: 'Elevated', range: '41–60' },
              { id: 'high', label: 'High', range: '61–80' },
              { id: 'critical', label: 'Critical', range: '81–100' },
            ].map((b) => {
              const active = classification?.id === b.id;
              return (
                <motion.div
                  key={b.id}
                  whileHover={{ y: -2 }}
                  className={`rounded-xl px-2.5 py-2 border text-center transition-all ${
                    active
                      ? `${BAND_COLORS[b.id].bg} ${BAND_COLORS[b.id].text} ring-1 ring-offset-1 ring-copper-200`
                      : 'bg-ivory-200/60 border-sand/70 text-taupe'
                  }`}
                >
                  <p className="text-[11px] font-bold">{b.label}</p>
                  <p className="text-[10px] font-semibold tabular-nums opacity-85">{b.range}</p>
                </motion.div>
              );
            })}
          </div>

          <p className="text-[11px] text-taupe border-t border-ivory-300 pt-3 leading-relaxed">
            <strong className="text-espresso-700">Educational Risk Scoring Notice:</strong>{' '}
            This deterministic rule-based score is designed for corporate analysis education and portfolio review. It is <strong>not</strong> a bank credit rating, regulatory PD model, or lending decision.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
