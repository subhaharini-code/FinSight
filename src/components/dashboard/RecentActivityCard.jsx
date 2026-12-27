import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart2,
  Clock,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

const TYPE_STYLES = {
  statement: { icon: FileSpreadsheet, bg: 'bg-copper-50 text-copper-600 border-copper-200/70' },
  rating: { icon: Award, bg: 'bg-sage-soft text-sage border-sage-border/70' },
  alert: { icon: AlertTriangle, bg: 'bg-ochre-soft text-ochre border-ochre-border/70' },
  benchmark: { icon: BarChart2, bg: 'bg-ivory-200 text-espresso-700 border-sand' },
  report: { icon: FileText, bg: 'bg-copper-50 text-copper-700 border-copper-200/70' },
};

const FILTERS = ['All', 'Ratings', 'Alerts', 'Reports'];

export function RecentActivityCard({ activities, onViewAll }) {
  const [filter, setFilter] = useState('All');

  const filtered = activities.filter((item) => {
    if (filter === 'All') return true;
    if (filter === 'Ratings') return item.type === 'rating' || item.type === 'benchmark';
    if (filter === 'Alerts') return item.type === 'alert';
    if (filter === 'Reports') return item.type === 'report' || item.type === 'statement';
    return true;
  });

  return (
    <div className="rounded-3xl card-surface p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-copper-50 border border-copper-200/70 text-copper-600">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-espresso">
              Recent Activity
            </h2>
            <p className="text-xs text-taupe">Latest filings, covenant checks &amp; underwriting events</p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="inline-flex items-center rounded-xl bg-ivory-200 p-1 border border-sand/70">
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`relative rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activityFilterPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                    />
                  )}
                  <span className="relative z-10">{f}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onViewAll}
            className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-copper-700 hover:text-copper-800 transition-colors"
          >
            Reports
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="divide-y divide-ivory-300/80">
        <AnimatePresence mode="popLayout">
          {filtered.map((item, idx) => {
            const style = TYPE_STYLES[item.type] || TYPE_STYLES.statement;
            const Icon = style.icon;
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.28, delay: idx * 0.04, ease: LUXE_EASE }}
                whileHover={{ x: 4, backgroundColor: 'rgba(245, 238, 229, 0.55)' }}
                className="flex items-center justify-between gap-4 py-3.5 px-2.5 -mx-2.5 rounded-xl transition-colors cursor-default"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.bg}`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-espresso truncate">{item.title}</p>
                    <div className="flex items-center gap-2 text-xs text-taupe mt-0.5">
                      <span className="font-semibold text-espresso-700/80 truncate">
                        {item.company}
                      </span>
                      <span>·</span>
                      <span>{item.category}</span>
                      <span className="hidden sm:inline">·</span>
                      <span className="hidden sm:inline">{item.time}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[13px] font-extrabold text-espresso tabular-nums">
                    {item.metric}
                  </p>
                  <p
                    className={`text-[11px] font-bold ${
                      item.positive ? 'text-sage' : 'text-ochre'
                    }`}
                  >
                    {item.delta}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

