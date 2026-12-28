import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Scale,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { formatCr } from '../../utils/threeStatements.js';

/**
 * Animated profitability flow ribbon for the Income Statement tab.
 * Hovering each node reveals its accounting formula with smooth spring lift.
 */
export function IncomeEquationRibbon({ model }) {
  const [activeKey, setActiveKey] = useState('pat');
  if (!model) return null;
  const { lines, margins } = model.income;

  const nodes = [
    { key: 'revenue', label: 'Revenue', value: lines.revenue, formula: 'Top-line sales & services', tone: 'espresso' },
    { key: 'grossProfit', label: 'Gross Profit', value: lines.grossProfit, formula: 'Revenue − COGS', margin: margins.grossMargin, tone: 'copper' },
    { key: 'ebitda', label: 'EBITDA', value: lines.ebitda ?? model.income.fallbackEbitda, formula: 'GP + Other Op. Inc − OpEx', margin: margins.ebitdaMargin, tone: 'copper' },
    { key: 'ebit', label: 'EBIT', value: lines.ebit, formula: 'EBITDA − D&A', margin: margins.ebitMargin, tone: 'espresso' },
    { key: 'pbt', label: 'PBT', value: lines.pbt, formula: 'EBIT − Finance Costs', tone: 'espresso' },
    { key: 'pat', label: 'Net Profit', value: lines.pat, formula: 'PBT − Tax Expense', margin: margins.netMargin, tone: 'hero' },
  ];

  const activeNode = nodes.find((n) => n.key === activeKey) || nodes[nodes.length - 1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: LUXE_EASE }}
      className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-6"
    >
      {/* Subtle drifting ambient copper glow */}
      <motion.div
        animate={{ x: [0, 30, 0], y: [0, -14, 0], opacity: [0.22, 0.36, 0.22] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-copper-200 blur-3xl"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-copper-50 border border-copper-200 text-copper-600">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <h3 className="text-sm font-bold text-espresso">
            Income Waterfall Cascade · {model.year}
          </h3>
        </div>
        <motion.span
          key={activeNode.key}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          className="inline-flex items-center gap-2 rounded-full bg-copper-50 border border-copper-200/80 px-3 py-1 text-[11px] font-semibold text-copper-800"
        >
          <span className="font-bold">{activeNode.label}:</span> {activeNode.formula}
        </motion.span>
      </div>

      {/* Horizontal animated nodes */}
      <div className="relative z-10 flex items-stretch gap-2 overflow-x-auto pb-2">
        {nodes.map((node, idx) => {
          const isSelected = node.key === activeKey;
          const isHero = node.tone === 'hero';
          const isMissing = node.value === null || node.value === undefined;
          return (
            <React.Fragment key={node.key}>
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: idx * 0.06, duration: 0.42, ease: LUXE_EASE }}
                whileHover={{ y: -4, scale: 1.025 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveKey(node.key)}
                className={`relative flex-1 min-w-[138px] text-left rounded-2xl p-3.5 border transition-all ${
                  isHero
                    ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-copper'
                    : isSelected
                    ? 'bg-copper-50/90 border-copper-400 shadow-soft text-espresso'
                    : 'bg-ivory-50/95 border-sand hover:border-copper-300 text-espresso'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10.5px] font-bold uppercase tracking-wider ${
                      isHero ? 'text-copper-100' : 'text-taupe'
                    }`}
                  >
                    {node.label}
                  </span>
                  {node.margin !== undefined && node.margin !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isHero ? 'bg-white/20 text-ivory-50' : 'bg-ivory-200 text-copper-800'
                      }`}
                    >
                      {node.margin.toFixed(1)}%
                    </span>
                  )}
                </div>

                <p
                  className={`mt-2 text-lg font-extrabold tracking-tight tabular-nums ${
                    isMissing ? (isHero ? 'text-copper-100/80' : 'text-ochre') : ''
                  }`}
                >
                  {isMissing ? (
                    'Missing'
                  ) : (
                    <AnimatedCounter
                      value={node.value}
                      prefix="₹"
                      suffix=" Cr"
                      decimals={1}
                      duration={0.9 + idx * 0.08}
                    />
                  )}
                </p>

                {isSelected && !isHero && (
                  <motion.div
                    layoutId="incomeNodeIndicator"
                    className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-copper-500"
                  />
                )}
              </motion.button>

              {idx < nodes.length - 1 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 + idx * 0.06 }}
                  className="flex items-center justify-center shrink-0"
                >
                  <motion.span
                    animate={{ x: [0, 3, 0] }}
                    transition={{
                      duration: 2.2,
                      delay: idx * 0.25,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="text-copper-400"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </motion.span>
                </motion.div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </motion.div>
  );
}

/**
 * Bespoke animated SVG balance beam visually proving Assets = Liabilities + Equity.
 */
export function BalanceEquilibriumScale({ model }) {
  if (!model) return null;
  const { lines, legacySummary, isBalanced, balanceDiff } = model.balance;
  const totalAssets = lines.totalAssets ?? legacySummary.totalAssets;
  const totalLE =
    lines.totalLiabilitiesAndEquity ??
    (legacySummary.totalLiabilities !== null && legacySummary.totalEquity !== null
      ? legacySummary.totalLiabilities + legacySummary.totalEquity
      : null);

  // Smooth tilt angle clamped between -11 and +11 degrees
  const tiltDeg =
    balanceDiff === null || isBalanced
      ? 0
      : Math.max(-11, Math.min(11, -balanceDiff * 0.35));

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: LUXE_EASE }}
      className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-6"
    >
      {/* Status corner glow */}
      <motion.div
        animate={{ scale: [1, 1.12, 1], opacity: [0.22, 0.38, 0.22] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className={`pointer-events-none absolute -right-10 -bottom-10 h-48 w-48 rounded-full blur-3xl ${
          isBalanced === true
            ? 'bg-sage/30'
            : isBalanced === false
            ? 'bg-terracotta/30'
            : 'bg-ochre/25'
        }`}
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: live animated SVG scale */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <svg viewBox="0 0 280 148" className="w-full max-w-[270px] overflow-visible" aria-hidden="true">
            {/* Base pedestal */}
            <path d="M108 134 H172 L162 122 H118 Z" fill="#D8C4AE" />
            <rect x="136" y="42" width="8" height="82" rx="4" fill="#A94F22" />
            <circle cx="140" cy="40" r="8" fill="#C2632F" stroke="#FFFDFA" strokeWidth="2.5" />

            {/* Pivoting beam */}
            <motion.g
              style={{ originX: '140px', originY: '40px' }}
              animate={{ rotate: tiltDeg }}
              transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            >
              <rect x="34" y="37" width="212" height="6" rx="3" fill="#5A3A28" />
              <circle cx="42" cy="40" r="4" fill="#DE8E54" />
              <circle cx="238" cy="40" r="4" fill="#DE8E54" />

              {/* Left pan (Assets) */}
              <line x1="42" y1="42" x2="22" y2="86" stroke="#C2632F" strokeWidth="1.6" />
              <line x1="42" y1="42" x2="62" y2="86" stroke="#C2632F" strokeWidth="1.6" />
              <path d="M14 86 Q42 104 70 86 Z" fill="#C2632F" />
              <text x="42" y="114" textAnchor="middle" fill="#2B1B12" fontSize="9.5" fontWeight="700">
                ASSETS
              </text>

              {/* Right pan (Liab + Equity) */}
              <line x1="238" y1="42" x2="218" y2="86" stroke="#5A3A28" strokeWidth="1.6" />
              <line x1="238" y1="42" x2="258" y2="86" stroke="#5A3A28" strokeWidth="1.6" />
              <path d="M210 86 Q238 104 266 86 Z" fill="#5A3A28" />
              <text x="238" y="114" textAnchor="middle" fill="#2B1B12" fontSize="9.5" fontWeight="700">
                L + EQUITY
              </text>
            </motion.g>
          </svg>
        </div>

        {/* Right: numeric equation proof */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
                <Scale className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-espresso">
                  Accounting Identity Check · {model.year}
                </h3>
                <p className="text-[11px] text-taupe">Total Assets = Total Liabilities + Shareholders’ Equity</p>
              </div>
            </div>

            {isBalanced === true && (
              <motion.span
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft border border-sage-border px-3 py-1 text-xs font-bold text-sage"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sage opacity-60" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-sage" />
                </span>
                Balanced (₹0.00 Cr diff)
              </motion.span>
            )}
            {isBalanced === false && (
              <motion.span
                animate={{ x: [0, -3, 3, -2, 2, 0] }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft border border-terracotta-border px-3 py-1 text-xs font-bold text-terracotta"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Unbalanced by ₹{formatCr(Math.abs(balanceDiff))} Cr
              </motion.span>
            )}
            {isBalanced === null && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ochre-soft border border-ochre-border px-3 py-1 text-xs font-bold text-ochre">
                <AlertTriangle className="h-3.5 w-3.5" />
                Incomplete Line Items
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-copper-50/80 border border-copper-200/80 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">Total Assets</p>
              <p className="text-xl font-extrabold text-espresso tabular-nums mt-1">
                {totalAssets !== null ? (
                  <AnimatedCounter value={totalAssets} prefix="₹" suffix=" Cr" decimals={1} />
                ) : (
                  <span className="text-ochre text-base">Missing</span>
                )}
              </p>
            </div>
            <div className="rounded-2xl bg-ivory-200/80 border border-sand p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">Total Liab. + Equity</p>
              <p className="text-xl font-extrabold text-espresso tabular-nums mt-1">
                {totalLE !== null ? (
                  <AnimatedCounter value={totalLE} prefix="₹" suffix=" Cr" decimals={1} />
                ) : (
                  <span className="text-ochre text-base">Missing</span>
                )}
              </p>
            </div>
            <div className="rounded-2xl bg-ivory-50 border border-sand p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">Variance</p>
              <p
                className={`text-xl font-extrabold tabular-nums mt-1 ${
                  isBalanced === true
                    ? 'text-sage'
                    : isBalanced === false
                    ? 'text-terracotta'
                    : 'text-ochre'
                }`}
              >
                {balanceDiff !== null ? `₹${formatCr(balanceDiff, true)} Cr` : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Animated Cash Flow Bridge chart + Indirect Method accrual vs cash tax note.
 */
export function CashFlowBridgeChart({ model }) {
  if (!model) return null;
  const { lines, bsCash, cashDiff, isCashReconciled, taxTimingDiff } = model.cashFlow;

  const chartData = [
    { name: 'Opening', value: lines.openingCash ?? 0, missing: lines.openingCash === null, type: 'base' },
    { name: 'Operating CF', value: lines.ocf ?? 0, missing: lines.ocf === null, type: 'flow' },
    { name: 'Investing CF', value: lines.icf ?? 0, missing: lines.icf === null, type: 'flow' },
    { name: 'Financing CF', value: lines.fcf ?? 0, missing: lines.fcf === null, type: 'flow' },
    { name: 'Closing', value: lines.closingCash ?? 0, missing: lines.closingCash === null, type: 'base' },
  ];

  const hasChartValues = chartData.some((d) => !d.missing);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: LUXE_EASE }}
      className="rounded-3xl card-surface p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
                <Waves className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-espresso">
                  Cash Flow Bridge · {model.year}
                </h3>
                <p className="text-[11px] text-taupe">Indirect Method: Operating + Investing + Financing (₹ Cr)</p>
              </div>
            </div>
          </div>

          {!hasChartValues ? (
            <div className="h-[200px] rounded-2xl bg-ivory-200/60 border border-dashed border-sand flex items-center justify-center text-sm text-ochre font-semibold">
              Cash flow inputs missing — click Edit to reconcile cash bridge.
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 8, left: -14, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#665042', fontSize: 11.5, fontWeight: 600 }}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#876D5D', fontSize: 11 }} />
                  <ReferenceLine y={0} stroke="#C7B299" />
                  <Tooltip
                    cursor={{ fill: '#F5EEE5' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="rounded-xl border border-sand bg-ivory-50 px-3 py-2 shadow-floating text-xs">
                          <p className="font-bold text-espresso">{d.name}</p>
                          <p className="font-extrabold text-copper-700 tabular-nums mt-0.5">
                            {d.missing ? 'Missing data' : `₹${formatCr(d.value, d.type === 'flow')} Cr`}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="value" radius={[8, 8, 4, 4]} barSize={40} animationDuration={900}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.missing
                            ? '#E5D6C3'
                            : entry.type === 'base'
                            ? '#5A3A28'
                            : entry.value >= 0
                            ? '#2F6F4E'
                            : '#C2632F'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3">
          {/* Reconciliation status card */}
          <div className="rounded-2xl bg-copper-hero p-4 text-ivory-50 shadow-copper space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-copper-100">
                Cash Reconciliation
              </span>
              {isCashReconciled === true ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold">
                  <CheckCircle2 className="h-3 w-3" /> Matched
                </span>
              ) : isCashReconciled === false ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta px-2 py-0.5 text-[10.5px] font-bold">
                  <AlertTriangle className="h-3 w-3" /> Variance
                </span>
              ) : (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold">Pending</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-copper-100/85">Closing Cash (CF)</p>
                <p className="text-lg font-extrabold tabular-nums">
                  {lines.closingCash !== null ? `₹${formatCr(lines.closingCash)} Cr` : 'Missing'}
                </p>
              </div>
              <div>
                <p className="text-copper-100/85">Balance Sheet Cash</p>
                <p className="text-lg font-extrabold tabular-nums">
                  {bsCash !== null ? `₹${formatCr(bsCash)} Cr` : 'Missing'}
                </p>
              </div>
            </div>

            {cashDiff !== null && (
              <p className="text-[11px] text-copper-100 border-t border-white/20 pt-2">
                Reconciliation variance: <strong className="text-ivory-50">₹{formatCr(cashDiff, true)} Cr</strong>
              </p>
            )}
          </div>

          {/* Indirect vs Cash Tax distinction callout */}
          <div className="rounded-2xl bg-ivory-200/75 border border-sand p-3.5 text-xs space-y-1">
            <p className="font-bold text-espresso">Accrual Tax vs Cash Taxes Paid</p>
            <p className="text-taupe leading-relaxed">
              Under the Indirect Method, accrual tax expense reduces PAT on the Income Statement, while actual{' '}
              <strong className="text-espresso-700">Taxes Paid</strong> are deducted inside Operating Cash Flow.
            </p>
            {taxTimingDiff !== null && (
              <p className="text-[11px] font-semibold text-copper-700 tabular-nums pt-0.5">
                Timing / deferred tax spread: ₹{formatCr(taxTimingDiff, true)} Cr
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Animated Validation Summary Card displayed for the active statement tab.
 */
export function ValidationSummaryCard({ title, validation }) {
  if (!validation) return null;
  const { status, errors, warnings, missingFields } = validation;

  const tone =
    status === 'valid'
      ? {
          wrap: 'bg-sage-soft/75 border-sage-border text-sage',
          icon: CheckCircle2,
          label: 'All checks passed',
        }
      : status === 'error'
      ? {
          wrap: 'bg-terracotta-soft border-terracotta-border text-terracotta',
          icon: ShieldAlert,
          label: `${errors.length} validation error(s)`,
        }
      : {
          wrap: 'bg-ochre-soft border-ochre-border text-ochre',
          icon: AlertTriangle,
          label: missingFields.length > 0 ? `${missingFields.length} missing field(s)` : 'Review warnings',
        };

  const Icon = tone.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: LUXE_EASE }}
      className={`rounded-2xl border p-4 space-y-2 ${tone.wrap}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider">{title} Validation</span>
        </div>
        <span className="rounded-full bg-white/60 px-2.5 py-0.5 text-[11px] font-bold">
          {tone.label}
        </span>
      </div>

      {(errors.length > 0 || warnings.length > 0) && (
        <ul className="space-y-1 text-xs leading-relaxed pl-6 list-disc">
          {errors.map((err, i) => (
            <li key={`e-${i}`} className="font-semibold">
              {err}
            </li>
          ))}
          {warnings.map((warn, i) => (
            <li key={`w-${i}`} className="font-medium opacity-90">
              {warn}
            </li>
          ))}
        </ul>
      )}
      {status === 'valid' && (
        <p className="text-xs opacity-90">
          All required line items are present, formulas reconcile cleanly, and no invalid negative values were detected.
        </p>
      )}
    </motion.div>
  );
}
