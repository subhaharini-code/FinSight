import React from 'react';
import { motion } from 'framer-motion';

export function FinSightLogo({ compact = false }) {
  return (
    <motion.div
      className="flex items-center gap-3 select-none"
      whileHover={{ scale: 1.015 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
    >
      <div className="relative h-10 w-10 rounded-xl bg-copper-hero shadow-copper flex items-center justify-center overflow-hidden shrink-0">
        {/* Subtle luminous sheen */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent"
          initial={{ x: '-120%', y: '120%' }}
          animate={{ x: '120%', y: '-120%' }}
          transition={{ duration: 4.5, repeat: Infinity, repeatDelay: 5, ease: 'easeInOut' }}
        />
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10"
          aria-hidden="true"
        >
          <path
            d="M4 17L9 11.5L13 14.5L20 7"
            stroke="#FFFDFA"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 7H20V11.5"
            stroke="#FDE7D4"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="11.5" r="1.5" fill="#FFFDFA" />
          <circle cx="13" cy="14.5" r="1.5" fill="#FFFDFA" />
        </svg>
      </div>

      {!compact && (
        <div className="leading-tight">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-[21px] font-semibold tracking-tight text-espresso">
              FinSight
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-copper-500 inline-block mb-0.5" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-taupe">
            Credit Intelligence
          </p>
        </div>
      )}
    </motion.div>
  );
}

