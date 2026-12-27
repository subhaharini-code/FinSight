import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Building2,
  FileSpreadsheet,
  FileText,
  Gauge,
  LayoutDashboard,
  Scale,
  Settings,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../data/mockData.js';
import { FinSightLogo } from '../common/FinSightLogo.jsx';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';

const ICON_MAP = {
  overview: LayoutDashboard,
  companies: Building2,
  'financial-statements': FileSpreadsheet,
  'ratio-analysis': Gauge,
  'risk-analysis': ShieldAlert,
  benchmarking: Scale,
  'scenario-simulator': BarChart3,
  reports: FileText,
  settings: Settings,
};

const GROUPS = ['Workspace', 'Analysis', 'Intelligence', 'System'];

function SidebarContent({ activePage, onNavigate, onCloseMobile }) {
  return (
    <div className="flex h-full flex-col bg-[#F5EEE5] border-r border-sand shadow-sidebar select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-6 pt-6 pb-5">
        <button
          type="button"
          onClick={() => {
            onNavigate('overview');
            onCloseMobile?.();
          }}
          className="text-left focus:outline-none"
        >
          <FinSightLogo />
        </button>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-xl p-2 text-taupe hover:bg-ivory-300 hover:text-espresso transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Subtle divider */}
      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-sand-dark/60 to-transparent mb-3" />

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-2 space-y-5" aria-label="Primary Navigation">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <p className="px-3.5 mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-taupe-light">
                {group}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = ICON_MAP[item.id] || Activity;
                  const isActive = activePage === item.id;
                  return (
                    <li key={item.id}>
                      <motion.button
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          onCloseMobile?.();
                        }}
                        whileHover={{ x: isActive ? 0 : 3 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.18 }}
                        className={`group relative w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-copper-400 ${
                          isActive
                            ? 'text-copper-800'
                            : 'text-espresso-700/85 hover:text-espresso hover:bg-ivory-300/60'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="sidebarActivePill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-ivory-50 via-[#FFFBF5] to-copper-50/90 border border-copper-200/80 shadow-soft"
                          />
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="sidebarActiveBar"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-copper-hero"
                          />
                        )}
                        <span
                          className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                            isActive
                              ? 'bg-copper-100/80 text-copper-700'
                              : 'text-taupe group-hover:text-espresso'
                          }`}
                        >
                          <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.25 : 1.9} />
                        </span>
                        <span className="relative z-10 truncate">{item.label}</span>
                      </motion.button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Subtle Phase 1 portfolio card */}
      <div className="p-4 pt-2">
        <div className="relative overflow-hidden rounded-2xl bg-copper-hero p-4 text-ivory-50 shadow-copper">
          <svg
            className="absolute -right-4 -bottom-4 w-32 h-24 opacity-25 pointer-events-none"
            viewBox="0 0 160 100"
            fill="none"
          >
            <path
              d="M0 78 C35 35, 65 90, 100 45 C120 20, 140 35, 160 12"
              stroke="#FFF3E6"
              strokeWidth="2.5"
            />
            <path
              d="M0 90 C40 50, 72 95, 110 55 C130 33, 145 45, 160 28"
              stroke="#FFF3E6"
              strokeWidth="1.5"
            />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-copper-100">
              <Sparkles className="h-3 w-3" />
              Phase 2 Active
            </div>
            <p className="mt-1.5 text-xs font-semibold text-ivory-50 leading-snug">
              Company &amp; Financial Data Workspace
            </p>
            <p className="mt-1 text-[11px] text-copper-100/90 leading-relaxed">
              Persistent local storage with CSV import &amp; dynamic analytics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ activePage, onNavigate, mobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Fixed desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[264px]">
        <SidebarContent activePage={activePage} onNavigate={onNavigate} />
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={onCloseMobile}
              className="fixed inset-0 z-40 bg-espresso/30 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.34, ease: LUXE_EASE }}
              className="fixed inset-y-0 left-0 z-50 w-[276px] max-w-[85vw] lg:hidden"
            >
              <SidebarContent
                activePage={activePage}
                onNavigate={onNavigate}
                onCloseMobile={onCloseMobile}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

