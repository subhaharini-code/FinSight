import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Compass, TrendingUp } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function RiskTrendCharts({ riskSeries }) {
  const [compareMode, setCompareMode] = useState('radar');
  const years = riskSeries?.byYear || [];
  if (years.length === 0) return null;

  const overallTrendData = years.map((y) => ({
    year: y.year,
    score: y.overallScore,
    label: y.classification?.label || 'Insufficient Data',
  }));

  const categories = years[years.length - 1]?.categories || [];
  const barData = years.map((y) => {
    const row = { year: y.year };
    y.categories.forEach((c) => {
      row[c.id] = c.score;
    });
    return row;
  });

  const latestYr = years[years.length - 1];
  const prevYr = years.length >= 2 ? years[years.length - 2] : null;
  const radarData = categories.map((c) => ({
    dimension: c.label.replace(' Risk', ''),
    latest: c.score ?? 0,
    prev: prevYr?.categories.find((p) => p.id === c.id)?.score ?? null,
  }));

  const hasAnyScore = overallTrendData.some((d) => d.score !== null);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
      {/* Historical Overall Risk Trend */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.5, ease: LUXE_EASE }}
        className="xl:col-span-6 rounded-3xl card-surface p-5 sm:p-6 flex flex-col"
      >
        <div className="flex items-center gap-2.5 mb-4">
          <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-espresso">Historical Risk Score Trend</h3>
            <p className="text-xs text-taupe">0–100 scale across financial years (lower is safer)</p>
          </div>
        </div>

        {!hasAnyScore ? (
          <div className="flex-1 min-h-[240px] rounded-2xl bg-ivory-200/50 border border-dashed border-sand flex items-center justify-center text-sm font-semibold text-ochre">
            Insufficient historical data to plot risk trend.
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overallTrendData} margin={{ top: 10, right: 12, left: -16, bottom: 2 }}>
                <defs>
                  <linearGradient id="riskTrendCopper" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C2632F" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#FAF6F1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                {/* Soft shaded band guides */}
                <ReferenceArea y1={0} y2={20} fill="#2F6F4E" fillOpacity={0.06} />
                <ReferenceArea y1={20} y2={40} fill="#B47619" fillOpacity={0.05} />
                <ReferenceArea y1={60} y2={100} fill="#B13D2E" fillOpacity={0.05} />
                <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                <XAxis
                  dataKey="year"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#665042', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#876D5D', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2.5 shadow-floating text-xs">
                        <p className="font-bold text-espresso">{p.year}</p>
                        <p className="text-sm font-extrabold text-copper-700 tabular-nums mt-0.5">
                          {p.score !== null ? `${p.score} / 100` : 'Insufficient Data'}
                        </p>
                        <p className="text-[11px] text-taupe">{p.label}</p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  connectNulls={false}
                  stroke="#C2632F"
                  strokeWidth={3}
                  fill="url(#riskTrendCopper)"
                  dot={{ r: 5.5, fill: '#FFFDFA', stroke: '#C2632F', strokeWidth: 2.5 }}
                  activeDot={{ r: 7.5, fill: '#C2632F', stroke: '#FFFDFA', strokeWidth: 2.5 }}
                  animationDuration={950}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </motion.div>

      {/* Category Comparison Across Years (Radar / Grouped Bar Toggle) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.5, delay: 0.08, ease: LUXE_EASE }}
        className="xl:col-span-6 rounded-3xl card-surface p-5 sm:p-6 flex flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200 flex items-center justify-center text-copper-600">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-espresso">Dimension Comparison</h3>
              <p className="text-xs text-taupe">Risk profile across categories &amp; financial years</p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-ivory-200 p-1 border border-sand/70">
            {[
              { id: 'radar', label: 'Radar', icon: Compass },
              { id: 'bars', label: 'Bars', icon: BarChart3 },
            ].map((m) => {
              const active = compareMode === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCompareMode(m.id)}
                  className={`relative inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                    active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="riskCompareModePill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {compareMode === 'radar' ? (
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                <PolarGrid stroke="#E4D6C5" />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: '#533728', fontSize: 11, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#876D5D', fontSize: 9.5 }}
                />
                {prevYr && (
                  <Radar
                    name={prevYr.year}
                    dataKey="prev"
                    stroke="#5A3A28"
                    fill="#5A3A28"
                    fillOpacity={0.14}
                    strokeWidth={2}
                    animationDuration={850}
                  />
                )}
                <Radar
                  name={latestYr.year}
                  dataKey="latest"
                  stroke="#C2632F"
                  fill="#D67A40"
                  fillOpacity={0.32}
                  strokeWidth={2.5}
                  animationDuration={950}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                <Tooltip />
              </RadarChart>
            ) : (
              <BarChart data={barData} margin={{ top: 10, right: 8, left: -16, bottom: 2 }}>
                <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                <XAxis
                  dataKey="year"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#665042', fontSize: 11.5, fontWeight: 600 }}
                />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#876D5D', fontSize: 11 }} />
                <Tooltip cursor={{ fill: '#F5EEE5' }} />
                <Legend wrapperStyle={{ fontSize: '10.5px', fontWeight: 600 }} />
                <Bar dataKey="liquidity" name="Liquidity" fill="#2F6F4E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profitability" name="Profitability" fill="#DE8E54" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leverage" name="Leverage" fill="#C2632F" radius={[4, 4, 0, 0]} />
                <Bar dataKey="debtServicing" name="Debt Service" fill="#5A3A28" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cashFlow" name="Cash Flow" fill="#B47619" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}
