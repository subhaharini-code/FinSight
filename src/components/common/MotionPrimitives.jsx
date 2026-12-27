import React from 'react';
import { motion } from 'framer-motion';

export const LUXE_EASE = [0.22, 1, 0.36, 1];

export const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

export const cardEntranceVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: LUXE_EASE,
    },
  },
};

export function PageTransition({ children, pageKey }) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.36, ease: LUXE_EASE }}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: LUXE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({ children, className = '' }) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div variants={cardEntranceVariants} className={className}>
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  value,
  max = 100,
  barClassName = 'bg-copper-bar',
  trackClassName = 'bg-ivory-300',
  heightClass = 'h-2',
  delay = 0.15,
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={`w-full overflow-hidden rounded-full ${trackClassName} ${heightClass}`}>
      <motion.div
        className={`h-full rounded-full ${barClassName}`}
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.85, delay, ease: LUXE_EASE }}
      />
    </div>
  );
}

export function ActionButton({
  children,
  onClick,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  const styles =
    variant === 'primary'
      ? 'bg-copper-hero text-ivory-50 shadow-copper hover:brightness-105'
      : variant === 'secondary'
      ? 'bg-ivory-50 text-espresso border border-sand hover:border-copper-300 hover:bg-copper-50/50'
      : 'bg-ivory-200 text-espresso-700 hover:bg-ivory-300';

  return (
    <motion.button
      type={type}
      onClick={onClick}
      whileHover={{ y: -1.5, scale: 1.015 }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-copper-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory-100 ${styles} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-espresso">{title}</h2>
        {subtitle && <p className="text-sm text-taupe mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

