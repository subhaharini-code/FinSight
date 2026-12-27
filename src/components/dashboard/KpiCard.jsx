import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { AnimatedCounter } from '../common/AnimatedCounter.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

export function KpiCard({
  title,
  metric,
  icon: Icon,
  index = 0,
  sparklineId,
  accentTone = 'copper',
}) {
  const sparkData = metric.sparkline.map((v, i) => ({ i, v }));
  const strokeColor = metric.positive
    ? accentTone === 'espresso'
      ? '#6B442D'
      : '#C2632F'
    : '#B13D2E';
  const fillStart = metric.positive
    ? accentTone === 'espresso'
      ? '#9A6D52'
      : '#DE8E54'
    : '#D97B6C';

  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.008 }}
      transition={{ duration: 0.28, ease: LUXE_EASE }}
      className="group relative overflow-hidden rounded-2xl card-surface p-5 sm:p-6 hover:border-copper-300/90 hover:shadow-card-hover transition-all duration-300"
    >
      {/* Subtle top-right ambient radial glow on hover */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-copper-200/0 blur-2xl transition-all duration-500 group-hover:bg-copper-200/45" />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            whileHover={{ rotate: 6, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              accentTone === 'espresso'
                ? 'bg-ivory-200 border-sand text-espresso-700'
                : 'bg-copper-50 border-copper-200/70 text-copper-600'
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
          </motion.div>
          <p className="text-[13px] font-semibold text-taupe-dark truncate">{title}</p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            metric.positive
              ? 'bg-sage-soft text-sage border border-sage-border/70'
              : 'bg-terracotta-soft text-terracotta border border-terracotta-border/70'
          }`}
        >
          {metric.positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {metric.delta}
        </span>
      </div>

      <div className="relative z-10 mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[28px] sm:text-[31px] font-extrabold tracking-tight text-espresso leading-none">
            <AnimatedCounter
              value={metric.value}
              prefix={metric.prefix}
              suffix={metric.suffix}
              decimals={metric.decimals}
              duration={1.0 + index * 0.08}
            />
          </div>
          <p className="mt-2 text-xs font-medium text-taupe truncate">{metric.subtitle}</p>
        </div>

        {/* Mini animated sparkline */}
        <div className="h-12 w-24 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
              <defs>
                <linearGradient id={`spark-${sparklineId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={fillStart} stopOpacity={0.34} />
                  <stop offset="100%" stopColor={fillStart} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#spark-${sparklineId})`}
                isAnimationActive={true}
                animationDuration={950}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subtle bottom copper hairline on hover */}
      <div className="absolute bottom-0 left-0 h-[2.5px] w-0 bg-copper-bar transition-all duration-500 group-hover:w-full" />
    </motion.div>
  );
}

