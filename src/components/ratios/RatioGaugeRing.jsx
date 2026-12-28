import React from 'react';
import { motion } from 'framer-motion';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

const HEALTH_COLORS = {
  healthy: { stroke: '#2F6F4E', glow: '#5AA47C', bg: '#EBF4EE' },
  moderate: { stroke: '#B47619', glow: '#E0A74F', bg: '#FCF3E2' },
  concerning: { stroke: '#B13D2E', glow: '#D97365', bg: '#FAECE9' },
  'not-applicable': { stroke: '#B85D2E', glow: '#E2975E', bg: '#FDF3EC' },
  unavailable: { stroke: '#C8B8A5', glow: '#D9CCB9', bg: '#F2EAE0' },
};

/**
 * Animated semicircular SVG dial with sweeping spring needle.
 */
export function RatioGaugeRing({ health = 'unavailable', ratioId = 'dial', size = 84 }) {
  const palette = HEALTH_COLORS[health] || HEALTH_COLORS.unavailable;

  // Target arc percentage & needle angle (-82deg left -> +82deg right)
  const level =
    health === 'healthy'
      ? 0.86
      : health === 'moderate'
      ? 0.54
      : health === 'concerning'
      ? 0.24
      : health === 'not-applicable'
      ? 0.5
      : 0;

  const angleDeg = -84 + level * 168;
  const r = 34;
  const halfCirc = Math.PI * r; // semicircle path length
  const dashOffset = halfCirc * (1 - level);

  return (
    <div className="relative flex flex-col items-center shrink-0" style={{ width: size, height: size * 0.62 }}>
      <svg viewBox="0 0 88 54" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`dial-grad-${ratioId}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={palette.glow} />
            <stop offset="100%" stopColor={palette.stroke} />
          </linearGradient>
        </defs>

        {/* Track arc */}
        <path
          d="M 10 46 A 34 34 0 0 1 78 46"
          fill="none"
          stroke="#EADFD1"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Animated active arc */}
        <motion.path
          d="M 10 46 A 34 34 0 0 1 78 46"
          fill="none"
          stroke={`url(#dial-grad-${ratioId})`}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={halfCirc}
          initial={{ strokeDashoffset: halfCirc }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.05, ease: LUXE_EASE }}
        />

        {/* Pivoting needle */}
        <motion.g
          style={{ originX: '44px', originY: '46px' }}
          initial={{ rotate: -84 }}
          animate={{ rotate: angleDeg }}
          transition={{ type: 'spring', stiffness: 110, damping: 14, delay: 0.15 }}
        >
          <line x1="44" y1="46" x2="44" y2="18" stroke="#2B1B12" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="44" cy="18" r="2.2" fill={palette.stroke} />
        </motion.g>

        {/* Hub pivot */}
        <circle cx="44" cy="46" r="4.2" fill="#2B1B12" stroke="#FFFDFA" strokeWidth="1.8" />
      </svg>
    </div>
  );
}
