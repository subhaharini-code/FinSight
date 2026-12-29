import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  Check,
  Compass,
  Crown,
  Layers,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LedgerSketchArt } from '../components/common/FinanceSketchArt.jsx';
import { LUXE_EASE, ScrollReveal } from '../components/common/MotionPrimitives.jsx';
import {
  BENCHMARK_GUIDELINE_NOTES,
  compareCompanies,
} from '../utils/benchmarkingEngine.js';
import { BAND_COLORS } from '../components/risk/RiskScoreGauge.jsx';

const PEER_COLORS = ['#C2632F', '#5A3A28', '#2F6F4E', '#B47619'];
const RATIO_GROUPS = [
  { id: 'all', label: 'All 17' },
  { id: 'liquidity', label: 'Liquidity' },
  { id: 'profitability', label: 'Profitability' },
  { id: 'leverage', label: 'Leverage' },
  { id: 'efficiency', label: 'Efficiency' },
  { id: 'cashFlow', label: 'Cash Flow' },
];

export function BenchmarkingPage({ companies = [], selectedCompany }) {
  const [selectedIds, setSelectedIds] = useState(() =>
    companies.slice(0, Math.min(3, companies.length)).map((c) => c.id)
  );
  const [targetYear, setTargetYear] = useState('');
  const [chartMetric, setChartMetric] = useState('revenue');
  const [ratioGroup, setRatioGroup] = useState('all');
  const [activeView, setActiveView] = useState('overview');

  // Keep selectedIds synced if companies are added/deleted
  useEffect(() => {
    setSelectedIds((prev) => {
      const valid = prev.filter((id) => companies.some((c) => c.id === id));
      if (valid.length >= 2) return valid;
      const needed = companies.slice(0, Math.min(3, companies.length)).map((c) => c.id);
      return [...new Set([...valid, ...needed])].slice(0, 4);
    });
  }, [companies]);

  const comparison = useMemo(
    () => compareCompanies({ companies, selectedIds, targetYear }),
    [companies, selectedIds, targetYear]
  );

  useEffect(() => {
    if (comparison.resolvedYear && !targetYear) {
      setTargetYear(comparison.resolvedYear);
    }
  }, [comparison.resolvedYear, targetYear]);

  const toggleCompany = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // Keep at least 2 peers selected
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) return prev; // Max 4 peers
      return [...prev, id];
    });
  };

  if (companies.length < 2) {
    return (
      <div className="rounded-3xl card-surface p-12 text-center space-y-3">
        <Scale className="mx-auto h-10 w-10 text-copper-500" />
        <h3 className="text-lg font-bold text-espresso">Select at least 2 companies to benchmark</h3>
        <p className="text-sm text-taupe max-w-md mx-auto">
          Add another corporate entity in the Companies tab to run side-by-side financial, ratio, and credit risk comparisons.
        </p>
      </div>
    );
  }

  const barMetricMeta =
    comparison.coreRows.find((r) => r.id === chartMetric) || comparison.coreRows[0];
  const barChartData = comparison.peers.map((p, idx) => ({
    name: p.shortName,
    value: p.core[barMetricMeta.id] ?? 0,
    missing: p.core[barMetricMeta.id] === null || p.core[barMetricMeta.id] === undefined,
    color: PEER_COLORS[idx % PEER_COLORS.length],
    year: p.actualYear || 'No FY',
  }));

  // Radar data comparing 5 category risk resilience (100 - riskScore so outward = healthier!)
  const radarData = comparison.riskCategoryRows.map((row) => {
    const entry = { dimension: row.label.replace(' Risk', '') };
    comparison.peers.forEach((p) => {
      const valObj = row.values.find((v) => v.id === p.id);
      entry[p.id] = valObj && valObj.value !== null ? 100 - valObj.value : 0;
    });
    return entry;
  });

  const filteredRatioRows =
    ratioGroup === 'all'
      ? comparison.ratioRows
      : comparison.ratioRows.filter((r) => r.category === ratioGroup);

  return (
    <div className="space-y-6">
      {/* Hero Banner with Hand-Drawn Animated Finance Sketch */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="relative overflow-hidden rounded-3xl card-surface p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge label="Dynamic Multi-Company Peer Suite" />
              <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
                <Sparkles className="h-3 w-3 text-copper-600" />
                Phase 6 · 2–4 Peer Matrix
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-espresso">
              Comparative Benchmarking Ledger
            </h2>
            <p className="text-sm text-taupe max-w-xl">
              Compare core statements, all 17 Phase 4 ratios, and Phase 5 credit risk scores side by side using live stored records.
            </p>
          </div>
          <div className="lg:col-span-5">
            <LedgerSketchArt className="h-[116px] w-full" />
          </div>
        </div>
      </motion.section>

      {/* Company Selection (2–4) & Target FY Selector */}
      <div className="rounded-3xl card-surface p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-copper-600" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-espresso">
              Select 2–4 Companies ({selectedIds.length} selected)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-taupe">
              <Calendar className="h-3.5 w-3.5 text-copper-600" />
              Common FY:
            </span>
            {comparison.availableYears.map((yr) => {
              const active = yr === comparison.resolvedYear;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setTargetYear(yr)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition-all ${
                    active
                      ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-soft'
                      : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {companies.map((c) => {
            const checked = selectedIds.includes(c.id);
            const idx = selectedIds.indexOf(c.id);
            const dotColor = checked ? PEER_COLORS[idx % PEER_COLORS.length] : '#C8B8A5';
            return (
              <motion.button
                key={c.id}
                type="button"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => toggleCompany(c.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all ${
                  checked
                    ? 'bg-copper-50 border-copper-400 text-espresso shadow-soft'
                    : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300 hover:text-espresso'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
                <span>{c.shortName}</span>
                {selectedCompany?.id === c.id && (
                  <span className="text-[9.5px] uppercase text-copper-700 font-extrabold">(Active)</span>
                )}
                {checked && <Check className="h-3.5 w-3.5 text-copper-700" />}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Warning Banners: Year Mismatch & Bank/FI Guardrail */}
      {(comparison.flags.hasYearMismatch || comparison.flags.hasFinancialInstitution) && (
        <div className="space-y-2.5">
          {comparison.flags.hasYearMismatch && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-ochre-soft border border-ochre-border px-4 py-3 text-xs font-semibold text-ochre">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Incompatible Financial Years Detected:</strong> Some selected companies lack{' '}
                {comparison.resolvedYear}; their latest available year is shown and flagged per column.
              </span>
            </div>
          )}
          {comparison.flags.hasFinancialInstitution && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-copper-50 border border-copper-200 px-4 py-3 text-xs font-semibold text-copper-800">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>Financial Institution Guardrail:</strong> Your selection includes a Banking / Financial Services entity. Industrial benchmark rankings are suppressed where inappropriate.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-ivory-200 p-1.5 border border-sand/80">
        {[
          { id: 'overview', label: 'Core & Charts' },
          { id: 'ratios', label: 'All 17 Ratios' },
          { id: 'risk', label: 'Credit Risk Compare' },
        ].map((t) => {
          const active = activeView === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveView(t.id)}
              className={`relative rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="benchmarkViewTab"
                  transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-ivory-50 shadow-soft border border-copper-200/80"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'overview' && (
          <motion.div
            key="bm-overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
            className="space-y-6"
          >
            {/* Bar + Radar Side-by-Side */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
              <div className="xl:col-span-7 rounded-3xl card-surface p-5 sm:p-6 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-copper-600" />
                    <h3 className="text-sm font-bold text-espresso">Core Metric Bar Comparison</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {comparison.coreRows.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setChartMetric(m.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                          chartMetric === m.id
                            ? 'bg-copper-50 border-copper-300 text-copper-800'
                            : 'bg-ivory-50 border-sand text-taupe hover:text-espresso'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData} margin={{ top: 12, right: 12, left: -10, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#533728', fontSize: 12, fontWeight: 600 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#876D5D', fontSize: 11 }} />
                      <Tooltip
                        cursor={{ fill: '#F5EEE5' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-sand bg-ivory-50 px-3 py-2 shadow-floating text-xs">
                              <p className="font-bold text-espresso">{d.name} ({d.year})</p>
                              <p className="font-extrabold text-copper-700 tabular-nums mt-0.5">
                                {d.missing ? 'Missing data' : `₹${d.value.toFixed(1)} Cr`}
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="value" radius={[10, 10, 4, 4]} barSize={46} animationDuration={850}>
                        {barChartData.map((d) => (
                          <Cell key={d.name} fill={d.missing ? '#E5D6C3' : d.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-5 rounded-3xl card-surface p-5 sm:p-6 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <Compass className="h-4 w-4 text-copper-600" />
                  <div>
                    <h3 className="text-sm font-bold text-espresso">Resilience Radar Profile</h3>
                    <p className="text-[11px] text-taupe">100 − Risk Score (outer edge = healthier)</p>
                  </div>
                </div>
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                      <PolarGrid stroke="#E4D6C5" />
                      <PolarAngleAxis dataKey="dimension" tick={{ fill: '#533728', fontSize: 10.5, fontWeight: 600 }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#876D5D', fontSize: 9 }} />
                      {comparison.peers.map((p, idx) => (
                        <Radar
                          key={p.id}
                          name={p.shortName}
                          dataKey={p.id}
                          stroke={PEER_COLORS[idx % PEER_COLORS.length]}
                          fill={PEER_COLORS[idx % PEER_COLORS.length]}
                          fillOpacity={0.14}
                          strokeWidth={2}
                        />
                      ))}
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Core Financials Side-by-Side Table */}
            <div className="rounded-3xl card-surface overflow-hidden">
              <div className="px-6 py-4 border-b border-sand bg-ivory-200/50 flex items-center gap-2">
                <Layers className="h-4 w-4 text-copper-600" />
                <h3 className="text-sm font-bold text-espresso">Core Financial Metrics (₹ Crores)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-ivory-200/70 border-b border-sand text-[11px] font-bold uppercase tracking-wider text-taupe">
                      <th className="py-3 px-6">Metric</th>
                      {comparison.peers.map((p) => (
                        <th key={p.id} className="py-3 px-4 text-right">
                          <div>{p.shortName}</div>
                          <div className={`text-[9.5px] font-semibold ${p.yearMismatch ? 'text-ochre' : 'text-taupe-light'}`}>
                            {p.actualYear || 'No FY'}
                            {p.yearMismatch ? ' ⚠' : ''}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300 text-sm">
                    {comparison.coreRows.map((row) => (
                      <tr key={row.id} className="hover:bg-ivory-200/40 transition-colors">
                        <td className="py-3 px-6 font-bold text-espresso">
                          {row.label}
                          <span className="ml-2 text-[10px] font-semibold text-taupe">
                            {row.higherIsBetter ? '↑ higher' : '↓ lower'}
                          </span>
                        </td>
                        {row.values.map((v) => {
                          const isBest = row.strongestId === v.id;
                          const isWorst = row.weakestId === v.id;
                          return (
                            <td
                              key={v.id}
                              className={`py-3 px-4 text-right tabular-nums ${
                                v.value === null
                                  ? 'text-ochre italic text-xs'
                                  : isBest
                                  ? 'text-sage font-extrabold bg-sage-soft/50'
                                  : isWorst
                                  ? 'text-terracotta font-semibold bg-terracotta-soft/35'
                                  : 'text-espresso font-medium'
                              }`}
                            >
                              {isBest && <Crown className="inline h-3.5 w-3.5 mr-1 -mt-0.5 text-sage" />}
                              {v.formatted}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'ratios' && (
          <motion.div
            key="bm-ratios"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
            className="space-y-4"
          >
            <div className="flex flex-wrap gap-2">
              {RATIO_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setRatioGroup(g.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-all ${
                    ratioGroup === g.id
                      ? 'bg-copper-hero border-copper-600 text-ivory-50'
                      : 'bg-ivory-50 border-sand text-taupe hover:text-espresso'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="rounded-3xl card-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-ivory-200/70 border-b border-sand text-[11px] font-bold uppercase tracking-wider text-taupe">
                      <th className="py-3 px-6">Ratio</th>
                      <th className="py-3 px-3">Category</th>
                      {comparison.peers.map((p) => (
                        <th key={p.id} className="py-3 px-4 text-right">
                          {p.shortName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300 text-xs sm:text-sm">
                    {filteredRatioRows.map((row) => (
                      <tr key={row.id} className="hover:bg-ivory-200/40">
                        <td className="py-3 px-6 font-bold text-espresso">{row.name}</td>
                        <td className="py-3 px-3 text-taupe capitalize">
                          {row.category === 'cashFlow' ? 'Cash Flow' : row.category}
                        </td>
                        {row.values.map((v) => {
                          const isBest = row.strongestId === v.id;
                          const isWorst = row.weakestId === v.id;
                          return (
                            <td
                              key={v.id}
                              className={`py-3 px-4 text-right tabular-nums ${
                                v.value === null
                                  ? 'text-ochre italic text-xs'
                                  : isBest
                                  ? 'text-sage font-extrabold bg-sage-soft/50'
                                  : isWorst
                                  ? 'text-terracotta font-semibold bg-terracotta-soft/35'
                                  : 'text-espresso'
                              }`}
                            >
                              {v.formatted}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'risk' && (
          <motion.div
            key="bm-risk"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
            className="space-y-5"
          >
            {/* Overall Risk Score Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {comparison.overallRisk.values.map((rv) => {
                const peer = comparison.peers.find((p) => p.id === rv.id);
                const pal = BAND_COLORS[rv.bandId] || BAND_COLORS.insufficient;
                const isBest = comparison.overallRisk.strongestId === rv.id;
                return (
                  <motion.div
                    key={rv.id}
                    whileHover={{ y: -3 }}
                    className={`rounded-3xl card-surface p-5 space-y-2.5 ${
                      isBest ? 'ring-1 ring-sage-border' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-espresso truncate">{peer?.shortName}</span>
                      {isBest && (
                        <span className="rounded-full bg-sage-soft border border-sage-border px-2 py-0.5 text-[10px] font-bold text-sage">
                          Lowest Risk
                        </span>
                      )}
                    </div>
                    <p className="text-3xl font-extrabold text-espresso tabular-nums">
                      {rv.score !== null ? `${rv.score}/100` : '—'}
                    </p>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pal.bg} ${pal.text}`}>
                      {rv.classification}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {/* Category-Wise Risk Table */}
            <div className="rounded-3xl card-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[660px]">
                  <thead>
                    <tr className="bg-ivory-200/70 border-b border-sand text-[11px] font-bold uppercase tracking-wider text-taupe">
                      <th className="py-3 px-6">Risk Dimension (Lower = Safer)</th>
                      {comparison.peers.map((p) => (
                        <th key={p.id} className="py-3 px-4 text-right">
                          {p.shortName}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-300 text-sm">
                    {comparison.riskCategoryRows.map((row) => (
                      <tr key={row.id} className="hover:bg-ivory-200/40">
                        <td className="py-3 px-6 font-bold text-espresso">{row.label}</td>
                        {row.values.map((v) => {
                          const isBest = row.strongestId === v.id;
                          const isWorst = row.weakestId === v.id;
                          return (
                            <td
                              key={v.id}
                              className={`py-3 px-4 text-right tabular-nums ${
                                v.value === null
                                  ? 'text-ochre italic text-xs'
                                  : isBest
                                  ? 'text-sage font-extrabold bg-sage-soft/50'
                                  : isWorst
                                  ? 'text-terracotta font-semibold bg-terracotta-soft/35'
                                  : 'text-espresso'
                              }`}
                            >
                              {v.value !== null ? `${v.value} / 100` : 'No Data'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Illustrative Notes */}
      <ScrollReveal>
        <div className="rounded-2xl bg-ivory-200/60 border border-sand p-4 text-xs text-taupe space-y-1">
          <p className="font-bold text-espresso-700 uppercase tracking-wider text-[10.5px]">
            Illustrative Benchmarking Notes
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {BENCHMARK_GUIDELINE_NOTES.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      </ScrollReveal>
    </div>
  );
}
