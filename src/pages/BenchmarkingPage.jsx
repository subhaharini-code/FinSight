import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Scale } from 'lucide-react';
import { BENCHMARK_PEERS } from '../data/mockData.js';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LUXE_EASE } from '../components/common/MotionPrimitives.jsx';

const METRICS = [
  { id: 'ebitdaMargin', label: 'EBITDA Margin', unit: '%' },
  { id: 'currentRatio', label: 'Current Ratio', unit: 'x' },
  { id: 'debtEquity', label: 'Debt-to-Equity', unit: 'x' },
  { id: 'roe', label: 'Return on Equity', unit: '%' },
  { id: 'revenue', label: 'Revenue (₹ Cr)', unit: ' Cr' },
];

function PeerTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-sand bg-ivory-50 px-3.5 py-2.5 shadow-floating">
      <p className="text-xs font-bold text-espresso">{label}</p>
      <p className="text-sm font-extrabold text-copper-700 tabular-nums mt-0.5">
        {payload[0].value}
        {unit}
      </p>
    </div>
  );
}

export function BenchmarkingPage({ selectedCompany }) {
  const [metricId, setMetricId] = useState('ebitdaMargin');
  const metric = METRICS.find((m) => m.id === metricId) || METRICS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <DemoDataBadge label="Illustrative Peer Set Comparison" />
          <p className="text-sm text-taupe mt-2">
            Compare <strong className="text-espresso">{selectedCompany.shortName}</strong> against
            coverage peers and the illustrative sector median.
          </p>
        </div>
      </div>

      {/* Metric selector */}
      <div className="flex flex-wrap gap-2">
        {METRICS.map((m) => {
          const active = m.id === metricId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetricId(m.id)}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors ${
                active
                  ? 'border-copper-300 bg-copper-50 text-copper-800 shadow-soft'
                  : 'border-sand bg-ivory-50 text-taupe hover:text-espresso'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="rounded-3xl card-surface p-6"
      >
        <div className="flex items-center gap-2.5 mb-5">
          <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center text-copper-600">
            <Scale className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-espresso">{metric.label} Comparison</h2>
            <p className="text-xs text-taupe">
              Active entity highlighted in burnt copper; sector median in espresso-taupe
            </p>
          </div>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={BENCHMARK_PEERS}
              margin={{ top: 12, right: 12, left: -12, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="4 5" stroke="#E9DEC9" vertical={false} />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#665042', fontSize: 12, fontWeight: 600 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#876D5D', fontSize: 11.5 }}
              />
              <Tooltip content={<PeerTooltip unit={metric.unit} />} cursor={{ fill: '#F5EEE5' }} />
              <Bar dataKey={metricId} radius={[10, 10, 4, 4]} barSize={46} animationDuration={850}>
                {BENCHMARK_PEERS.map((entry) => {
                  const isSelected = entry.name === selectedCompany.shortName;
                  const isMedian = entry.name === 'Sector Median';
                  return (
                    <Cell
                      key={entry.name}
                      fill={isSelected ? '#C2632F' : isMedian ? '#5A3A28' : '#E2C3A8'}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Peer table */}
      <div className="rounded-3xl card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-ivory-200/70 border-b border-sand/70 text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                <th className="py-3.5 px-6">Entity</th>
                <th className="py-3.5 px-4 text-right">Revenue (₹ Cr)</th>
                <th className="py-3.5 px-4 text-right">EBITDA %</th>
                <th className="py-3.5 px-4 text-right">Current Ratio</th>
                <th className="py-3.5 px-4 text-right">Debt/Equity</th>
                <th className="py-3.5 px-6 text-right">ROE %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-300 text-sm">
              {BENCHMARK_PEERS.map((peer) => {
                const isSelected = peer.name === selectedCompany.shortName;
                const isMedian = peer.name === 'Sector Median';
                return (
                  <tr
                    key={peer.name}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-copper-50/75 font-bold'
                        : isMedian
                        ? 'bg-ivory-200/60 font-semibold'
                        : 'hover:bg-ivory-200/40'
                    }`}
                  >
                    <td className="py-3.5 px-6 text-espresso">
                      {peer.name}
                      {isSelected && (
                        <span className="ml-2 rounded-full bg-copper-100 px-2 py-0.5 text-[10px] font-bold text-copper-800">
                          Selected
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">₹{peer.revenue.toFixed(1)}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{peer.ebitdaMargin.toFixed(1)}%</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{peer.currentRatio.toFixed(2)}x</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{peer.debtEquity.toFixed(2)}x</td>
                    <td className="py-3.5 px-6 text-right tabular-nums text-copper-700 font-bold">
                      {peer.roe.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

