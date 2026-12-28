import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function RatioTrendChart({ ratioSeries, categoryId, categoryLabel }) {
  const years = ratioSeries?.byYear || [];
  const sampleRatios = years[years.length - 1]?.byCategory?.[categoryId] || [];
  const [selectedRatioId, setSelectedRatioId] = useState(sampleRatios[0]?.id || '');
  const [chartType, setChartType] = useState('area');

  useEffect(() => {
    if (sampleRatios.length > 0 && !sampleRatios.some((r) => r.id === selectedRatioId)) {
      setSelectedRatioId(sampleRatios[0].id);
    }
  }, [categoryId, sampleRatios, selectedRatioId]);

  const activeMeta = sampleRatios.find((r) => r.id === selectedRatioId) || sampleRatios[0];
  if (!activeMeta) return null;

  const data = years.map((yrBundle) => {
    const r = yrBundle.byId?.[activeMeta.id];
    return {
      year: yrBundle.year,
      value: r?.status === 'ok' ? r.value : null,
      formatted: r?.formatted || 'N/A',
      health: r?.healthLabel || 'N/A',
    };
  });

  const hasValidPoint = data.some((d) => d.value !== null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.48, ease: LUXE_EASE }}
      className="rounded-3xl card-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-copper-50 border border-copper-200/80 text-copper-600">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-espresso">
              {categoryLabel} Multi-Year Trend
            </h3>
            <p className="text-xs text-taupe">
              Compare <strong className="text-espresso-700">{activeMeta.name}</strong> across financial years
            </p>
          </div>
        </div>

        {/* Chart Mode Toggle */}
        <div className="inline-flex self-start rounded-xl bg-ivory-200 p-1 border border-sand/70">
          {[
            { id: 'area', label: 'Curve', icon: TrendingUp },
            { id: 'bar', label: 'Bars', icon: BarChart3 },
          ].map((mode) => {
            const active = chartType === mode.id;
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setChartType(mode.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ratioChartModePill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ratio Metric Selector Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {sampleRatios.map((r) => {
          const isSelected = r.id === activeMeta.id;
          return (
            <motion.button
              key={r.id}
              type="button"
              whileHover={{ y: -1.5 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setSelectedRatioId(r.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold border transition-all ${
                isSelected
                  ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-soft'
                  : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300 hover:text-espresso'
              }`}
            >
              {r.name}
            </motion.button>
          );
        })}
      </div>

      {!hasValidPoint ? (
        <div className="h-[220px] rounded-2xl bg-ivory-200/50 border border-dashed border-sand flex items-center justify-center text-sm font-semibold text-ochre">
          Insufficient data to plot {activeMeta.name} across financial years.
        </div>
      ) : (
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart
                key={`area-${activeMeta.id}-${years.length}`}
                data={data}
                margin={{ top: 14, right: 16, left: -12, bottom: 2 }}
              >
                <defs>
                  <linearGradient id="ratioTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D67A40" stopOpacity={0.36} />
                    <stop offset="100%" stopColor="#FAF6F1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                <XAxis
                  dataKey="year"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#665042', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#876D5D', fontSize: 11.5 }}
                  tickFormatter={(v) => `${v}${activeMeta.unit}`}
                />
                <Tooltip
                  cursor={{ stroke: '#C26733', strokeWidth: 1.5, strokeDasharray: '4 4' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2.5 shadow-floating text-xs">
                        <p className="font-bold text-espresso">{p.year}</p>
                        <p className="text-sm font-extrabold text-copper-700 tabular-nums mt-0.5">
                          {p.formatted}
                        </p>
                        <p className="text-[11px] text-taupe mt-0.5">{p.health}</p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  connectNulls={false}
                  stroke="#C2632F"
                  strokeWidth={3}
                  fill="url(#ratioTrendFill)"
                  dot={{ r: 5, fill: '#FFFDFA', stroke: '#C2632F', strokeWidth: 2.5 }}
                  activeDot={{ r: 7, fill: '#C2632F', stroke: '#FFFDFA', strokeWidth: 2.5 }}
                  animationDuration={900}
                />
              </AreaChart>
            ) : (
              <BarChart
                key={`bar-${activeMeta.id}-${years.length}`}
                data={data}
                margin={{ top: 14, right: 16, left: -12, bottom: 2 }}
              >
                <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
                <XAxis
                  dataKey="year"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#665042', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#876D5D', fontSize: 11.5 }}
                  tickFormatter={(v) => `${v}${activeMeta.unit}`}
                />
                <Tooltip
                  cursor={{ fill: '#F5EEE5' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2.5 shadow-floating text-xs">
                        <p className="font-bold text-espresso">{p.year}</p>
                        <p className="text-sm font-extrabold text-copper-700 tabular-nums mt-0.5">
                          {p.formatted}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  fill="#C2632F"
                  radius={[10, 10, 4, 4]}
                  barSize={48}
                  animationDuration={850}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
