import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Check, ChevronDown, ShieldCheck } from 'lucide-react';
import { LUXE_EASE } from './MotionPrimitives.jsx';

export function CompanySelector({ companies = [], selectedCompany, onSelect }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!selectedCompany || companies.length === 0) {
    return (
      <div className="rounded-2xl border border-sand bg-ivory-200/70 px-4 py-2.5 text-xs font-semibold text-taupe">
        No companies available
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.985 }}
        className="w-full sm:w-auto min-w-[270px] flex items-center justify-between gap-3 rounded-2xl border border-sand bg-ivory-50 px-4 py-2.5 shadow-soft hover:border-copper-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center shrink-0">
            <Building2 className="h-4 w-4 text-copper-600" />
          </div>
          <div className="text-left min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-espresso truncate">
                {selectedCompany.shortName}
              </span>
              <span className="rounded-md bg-ivory-200 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-espresso-700">
                {selectedCompany.creditRating}
              </span>
            </div>
            <p className="text-[11px] text-taupe truncate">
              {selectedCompany.sector} · {selectedCompany.fiscalYear}
            </p>
          </div>
        </div>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.22 }}>
          <ChevronDown className="h-4 w-4 text-taupe shrink-0" />
        </motion.div>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: LUXE_EASE }}
            role="listbox"
            className="absolute right-0 mt-2 w-full sm:w-[320px] rounded-2xl border border-sand bg-ivory-50 p-2 shadow-floating z-40"
          >
            <div className="px-3 py-2 flex items-center justify-between border-b border-ivory-300 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                Portfolio Entities ({companies.length})
              </span>
              <ShieldCheck className="h-3.5 w-3.5 text-copper-500" />
            </div>
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {companies.map((company) => {
                const isSelected = company.id === selectedCompany.id;
                return (
                  <motion.button
                    key={company.id}
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => {
                      onSelect(company.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-copper-50 border border-copper-200/80'
                        : 'hover:bg-ivory-200/70 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-espresso truncate">
                          {company.shortName}
                        </span>
                        <span className="rounded bg-ivory-200 px-1.5 py-0.5 text-[10px] font-bold text-espresso-700">
                          {company.creditRating}
                        </span>
                      </div>
                      <p className="text-xs text-taupe truncate">
                        {company.sector} ·{' '}
                        {company.hasFinancials
                          ? `Rev ${company.kpis.revenue.prefix}${company.kpis.revenue.value}${company.kpis.revenue.suffix}`
                          : 'No FY data'}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="h-6 w-6 rounded-full bg-copper-500 text-ivory-50 flex items-center justify-center shrink-0">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

