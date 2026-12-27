import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Gauge } from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LUXE_EASE, StaggerGrid, StaggerItem } from '../components/common/MotionPrimitives.jsx';

const CATEGORIES = [
  { id: 'liquidity', label: 'Liquidity' },
  { id: 'solvency', label: 'Solvency' },
  { id: 'profitability', label: 'Profitability' },
  { id: 'efficiency', label: 'Efficiency' },
];

export function RatioAnalysisPage({ companies, selectedCompany, onSelectCompany }) {
  const [category, setCategory] = useState('liquidity');

  if (!selectedCompany || !selectedCompany.hasFinancials) {
    return (
      <div className="space-y-6">
        {companies.length > 0 && selectedCompany && (
          <div className="flex justify-end">
            <CompanySelector
              companies={companies}
              selectedCompany={selectedCompany}
              onSelect={onSelectCompany}
            />
          </div>
        )}
        <div className="rounded-3xl card-surface p-10 text-center space-y-2">
          <h3 className="text-base font-bold text-espresso">No ratio data available yet</h3>
          <p className="text-sm text-taupe">
            Add at least one financial year record to automatically calculate liquidity, solvency, profitability, and efficiency ratios.
          </p>
        </div>
      </div>
    );
  }

  const items = selectedCompany.ratios[category] || [];

  const statusBadge = (status) => {
    if (status === 'Strong') return 'bg-sage-soft text-sage border-sage-border';
    if (status === 'Watch') return 'bg-ochre-soft text-ochre border-ochre-border';
    return 'bg-copper-50 text-copper-700 border-copper-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <DemoDataBadge label="Illustrative Ratio Diagnostics" />
          <p className="text-sm text-taupe mt-2">
            Peer-benchmarked financial ratios across liquidity, solvency, profitability, and operational efficiency.
          </p>
        </div>
        <CompanySelector
          companies={companies}
          selectedCompany={selectedCompany}
          onSelect={onSelectCompany}
        />
      </div>

      {/* Category tabs */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-ivory-200 p-1.5 border border-sand/70">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`relative rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="ratioCategoryPill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-ivory-50 shadow-soft border border-copper-200/80"
                />
              )}
              <span className="relative z-10">{cat.label}</span>
            </button>
          );
        })}
      </div>

      <StaggerGrid key={`${selectedCompany.id}-${category}`} className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {items.map((ratio) => (
          <StaggerItem key={ratio.name}>
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.25, ease: LUXE_EASE }}
              className="rounded-3xl card-surface p-6 hover:border-copper-300 hover:shadow-card-hover transition-all h-full flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-copper-50 border border-copper-200/70 text-copper-600">
                    <Gauge className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(
                      ratio.status
                    )}`}
                  >
                    {ratio.status}
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-bold text-espresso">{ratio.name}</h3>
                <p className="mt-1 text-xs text-taupe leading-relaxed">{ratio.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-ivory-300 flex items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                    {selectedCompany.shortName}
                  </p>
                  <p className="text-3xl font-extrabold tracking-tight text-espresso tabular-nums mt-0.5">
                    {ratio.value}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                    Sector Median
                  </p>
                  <p className="text-sm font-bold text-copper-700 tabular-nums mt-0.5">
                    {ratio.benchmark}
                  </p>
                </div>
              </div>
            </motion.div>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}

