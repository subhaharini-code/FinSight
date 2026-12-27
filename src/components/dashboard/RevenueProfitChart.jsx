import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

const TIMEFRAMES = ['12M', '6M', '4Q'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-2xl border border-sand bg-ivory-50/95 backdrop-blur-md px-4 py-3 shadow-floating min-w-[180px]">
      <div className="flex items-center justify-between gap-4 pb-2 mb-2 border-b border-ivory-300">
        <span className="text-xs font-bold uppercase tracking-wider text-taupe">{label}</span>
        <span className="rounded-full bg-copper-50 px-2 py-0.5 text-[10px] font-bold text-copper-700">
          {row.margin.toFixed(1)}% Margin
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-2 text-espresso-700 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-copper-500" />
            Revenue
          </span>
          <span className="font-bold text-espresso tabular-nums">₹{row.revenue.toFixed(1)} Cr</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-2 text-espresso-700 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-espresso-700" />
            Net Profit
          </span>
          <span className="font-bold text-espresso tabular-nums">₹{row.profit.toFixed(1)} Cr</span>
        </div>
      </div>
    </div>
  );
}

export function RevenueProfitChart({ company }) {
  const [timeframe, setTimeframe] = useState('12M');
  const [showRevenue, setShowRevenue] = useState(true);
  const [showProfit, setShowProfit] = useState(true);

  const data = company.chartSeries[timeframe] || company.chartSeries['12M'];
  const totalRev = data.reduce((sum, item) => sum + item.revenue, 0);
  const totalProfit = data.reduce((sum, item) => sum + item.profit, 0);
  const avgMargin = totalRev > 0 ? (totalProfit / totalRev) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.16, ease: LUXE_EASE }}
      className="rounded-3xl card-surface p-5 sm:p-6 flex flex-col h-full"
    >
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-copper-50 border border-copper-200/70 text-copper-600">
              <TrendingUp className="h-4 w-4" />
            </span>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-espresso">
              Revenue &amp; Net Profit Trend
            </h2>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-taupe">
            Interactive performance curve for{' '}
            <span className="font-semibold text-espresso-700">{company.shortName}</span> ·{' '}
            {company.fiscalYear} (₹ Crores)
          </p>
        </div>

        {/* Timeframe pills with shared layoutId */}
        <div className="inline-flex self-start items-center rounded-xl bg-ivory-200 p-1 border border-sand/70">
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf;
            return (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="chartTimeframePill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                  />
                )}
                <span className="relative z-10">{tf}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary strip + series toggle */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ivory-200/65 border border-sand/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-taupe">
              Period Revenue
            </p>
            <p className="text-sm sm:text-base font-extrabold text-espresso tabular-nums">
              ₹{totalRev.toFixed(1)} Cr
            </p>
          </div>
          <div className="h-7 w-px bg-sand hidden sm:block" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-taupe">
              Period Profit
            </p>
            <p className="text-sm sm:text-base font-extrabold text-espresso tabular-nums">
              ₹{totalProfit.toFixed(1)} Cr
            </p>
          </div>
          <div className="h-7 w-px bg-sand hidden sm:block" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-taupe">
              Avg. Net Margin
            </p>
            <p className="text-sm sm:text-base font-extrabold text-copper-700 tabular-nums">
              {avgMargin.toFixed(1)}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRevenue((p) => (p && !showProfit ? p : !p))}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all ${
              showRevenue
                ? 'bg-copper-50 border-copper-300 text-copper-800'
                : 'bg-ivory-50 border-sand text-taupe-light opacity-65'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-copper-500" />
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setShowProfit((p) => (p && !showRevenue ? p : !p))}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-all ${
              showProfit
                ? 'bg-ivory-50 border-espresso-600/40 text-espresso'
                : 'bg-ivory-50 border-sand text-taupe-light opacity-65'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-espresso-700" />
            Net Profit
          </button>
        </div>
      </div>

      {/* Main Chart */}
      <div className="mt-5 h-[290px] sm:h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            key={`${company.id}-${timeframe}`}
            data={data}
            margin={{ top: 14, right: 10, left: -12, bottom: 2 }}
          >
            <defs>
              <linearGradient id="revenueCopperFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D67A40" stopOpacity={0.36} />
                <stop offset="55%" stopColor="#E7A573" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#FAF6F1" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="profitEspressoFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6D4832" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#FAF6F1" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
            <XAxis
              dataKey="period"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#876D5D', fontSize: 12, fontWeight: 600 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#876D5D', fontSize: 11.5, fontWeight: 500 }}
              tickFormatter={(v) => `₹${v}`}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: '#C26733', strokeWidth: 1.5, strokeDasharray: '4 4' }}
            />

            {showRevenue && (
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#C2632F"
                strokeWidth={3}
                fill="url(#revenueCopperFill)"
                activeDot={{
                  r: 6,
                  fill: '#FFFDFA',
                  stroke: '#C2632F',
                  strokeWidth: 3,
                }}
                isAnimationActive={true}
                animationDuration={950}
                animationEasing="ease-out"
              />
            )}

            {showProfit && (
              <Area
                type="monotone"
                dataKey="profit"
                name="Net Profit"
                stroke="#5A3A28"
                strokeWidth={2.4}
                fill="url(#profitEspressoFill)"
                activeDot={{
                  r: 5,
                  fill: '#FFFDFA',
                  stroke: '#5A3A28',
                  strokeWidth: 2.5,
                }}
                isAnimationActive={true}
                animationDuration={1100}
                animationEasing="ease-out"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

