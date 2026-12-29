import React from 'react';
import { motion } from 'framer-motion';
import { LUXE_EASE } from './MotionPrimitives.jsx';

/**
 * Hand-drawn editorial finance sketch animation for Benchmarking.
 * Draws itself stroke-by-stroke in warm espresso ink & burnt copper on parchment.
 */
export function LedgerSketchArt({ className = '' }) {
  const barHeights = [34, 52, 42, 68, 58, 78];

  return (
    <div className={`relative select-none pointer-events-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 340 132" className="w-full h-full overflow-visible" fill="none">
        {/* Drafting grid baseline */}
        <motion.path
          d="M 12 106 L 328 106"
          stroke="#C8B29A"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: LUXE_EASE }}
        />
        <motion.path
          d="M 18 22 L 18 112"
          stroke="#C8B29A"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: LUXE_EASE }}
        />

        {/* Faint drafting horizontal ruler lines */}
        {[40, 62, 84].map((y, idx) => (
          <motion.line
            key={y}
            x1="18"
            y1={y}
            x2="322"
            y2={y}
            stroke="#E4D6C5"
            strokeWidth="1"
            strokeDasharray="3 5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.8 }}
            transition={{ duration: 0.8, delay: 0.2 + idx * 0.1 }}
          />
        ))}

        {/* Hand-sketched comparative bar outlines with cross-hatch accent */}
        {barHeights.map((h, i) => {
          const x = 44 + i * 44;
          const y = 106 - h;
          const isCopper = i === 3 || i === 5;
          return (
            <g key={x}>
              <motion.rect
                x={x}
                y={y}
                width="22"
                height={h}
                rx="4"
                fill={isCopper ? 'rgba(194, 99, 47, 0.14)' : 'rgba(90, 58, 40, 0.06)'}
                stroke={isCopper ? '#C2632F' : '#6B4834'}
                strokeWidth={isCopper ? '1.8' : '1.3'}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.25 + i * 0.1, ease: LUXE_EASE }}
              />
              {/* Subtle breathing top ink tick */}
              <motion.line
                x1={x + 4}
                y1={y + 6}
                x2={x + 18}
                y2={y + 6}
                stroke={isCopper ? '#C2632F' : '#A88870'}
                strokeWidth="1"
                strokeLinecap="round"
                animate={{ opacity: [0.35, 0.9, 0.35] }}
                transition={{ duration: 3, delay: i * 0.25, repeat: Infinity, ease: 'easeInOut' }}
              />
            </g>
          );
        })}

        {/* Hand-drawn sweeping copper comparison arc */}
        <motion.path
          d="M 32 82 Q 95 62, 138 66 T 242 36 T 318 20"
          stroke="#C2632F"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.6, delay: 0.55, ease: LUXE_EASE }}
        />

        {/* Traveling luminous copper ink dot */}
        <motion.circle
          r="4"
          fill="#FFFDFA"
          stroke="#C2632F"
          strokeWidth="2.4"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            cx: [32, 138, 242, 318],
            cy: [82, 66, 36, 20],
          }}
          transition={{ duration: 4.4, delay: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Subtle editorial drafting compass circle */}
        <motion.circle
          cx="296"
          cy="48"
          r="26"
          stroke="#D8B698"
          strokeWidth="1"
          strokeDasharray="4 4"
          style={{ originX: '296px', originY: '48px' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        />

        {/* Small hand-drawn caption ticks */}
        <motion.text
          x="22"
          y="16"
          fill="#876D5D"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.16em"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 1.1 }}
        >
          PEER LEDGER · COMPARATIVE SKETCH
        </motion.text>
      </svg>
    </div>
  );
}

/**
 * Hand-drawn editorial blueprint animation for the Scenario Simulator.
 * Shows diverging Optimistic / Base / Pessimistic ink trajectories radiating from a node.
 */
export function BlueprintModelSketch({ className = '' }) {
  return (
    <div className={`relative select-none pointer-events-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 360 132" className="w-full h-full overflow-visible" fill="none">
        {/* Drafting coordinate box */}
        <motion.path
          d="M 18 22 L 18 108 L 340 108"
          stroke="#C4AD95"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: LUXE_EASE }}
        />

        {/* Vertical drafting tick marks */}
        {[90, 165, 240, 315].map((x, idx) => (
          <motion.line
            key={x}
            x1={x}
            y1="26"
            x2={x}
            y2="108"
            stroke="#E4D6C5"
            strokeWidth="1"
            strokeDasharray="3 5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.25 + idx * 0.08 }}
          />
        ))}

        {/* Historical solid espresso ink line */}
        <motion.path
          d="M 22 86 Q 58 76, 90 78 T 156 64"
          stroke="#5A3A28"
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.0, delay: 0.2, ease: LUXE_EASE }}
        />

        {/* Fan-out shaded scenario cone */}
        <motion.path
          d="M 156 64 Q 230 34, 332 18 L 332 100 Q 230 92, 156 64 Z"
          fill="rgba(216, 130, 75, 0.11)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.95 }}
        />

        {/* Optimistic trajectory (Sage ink) */}
        <motion.path
          d="M 156 64 Q 235 38, 332 20"
          stroke="#2F6F4E"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.15, delay: 0.75, ease: LUXE_EASE }}
        />

        {/* Base trajectory (Espresso dashed) */}
        <motion.path
          d="M 156 64 Q 235 60, 332 56"
          stroke="#6B4834"
          strokeWidth="1.8"
          strokeDasharray="5 5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.05, delay: 0.85, ease: LUXE_EASE }}
        />

        {/* Pessimistic trajectory (Burnt Copper / Terracotta ink) */}
        <motion.path
          d="M 156 64 Q 235 84, 332 98"
          stroke="#B8442C"
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.15, delay: 0.95, ease: LUXE_EASE }}
        />

        {/* Origin pivot ring with soft pulse */}
        <motion.circle
          cx="156"
          cy="64"
          r="10"
          stroke="#C2632F"
          strokeWidth="1.2"
          animate={{ r: [7, 15, 7], opacity: [0.85, 0, 0.85] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut' }}
        />
        <circle cx="156" cy="64" r="4.5" fill="#C2632F" stroke="#FFFDFA" strokeWidth="2" />

        {/* Endpoint floating circles */}
        {[
          { cx: 332, cy: 20, fill: '#2F6F4E', label: 'BULL' },
          { cx: 332, cy: 56, fill: '#6B4834', label: 'BASE' },
          { cx: 332, cy: 98, fill: '#B8442C', label: 'BEAR' },
        ].map((pt, i) => (
          <g key={pt.label}>
            <motion.circle
              cx={pt.cx}
              cy={pt.cy}
              r="3.8"
              fill={pt.fill}
              stroke="#FFFDFA"
              strokeWidth="1.6"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1.55 + i * 0.1, type: 'spring' }}
            />
            <motion.text
              x={pt.cx - 8}
              y={pt.cy - 8}
              fill={pt.fill}
              fontSize="7.5"
              fontWeight="800"
              textAnchor="end"
              letterSpacing="0.08em"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
              transition={{ delay: 1.7 + i * 0.1 }}
            >
              {pt.label}
            </motion.text>
          </g>
        ))}

        {/* Blueprint title */}
        <motion.text
          x="24"
          y="16"
          fill="#876D5D"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.16em"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ delay: 0.6 }}
        >
          SCENARIO CONE · DOUBLE-ENTRY SKETCH
        </motion.text>
      </svg>
    </div>
  );
}
