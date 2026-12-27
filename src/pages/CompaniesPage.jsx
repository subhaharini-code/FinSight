import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Building2, MapPin, Search, ShieldCheck } from 'lucide-react';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  ActionButton,
  AnimatedProgressBar,
  LUXE_EASE,
  StaggerGrid,
  StaggerItem,
} from '../components/common/MotionPrimitives.jsx';

export function CompaniesPage({ companies, selectedCompany, onSelectCompany, onNavigate }) {
  const [filterSector, setFilterSector] = useState('All');
  const [query, setQuery] = useState('');

  const sectors = ['All', ...new Set(companies.map((c) => c.sector))];
  const filtered = companies.filter((c) => {
    const matchSector = filterSector === 'All' || c.sector === filterSector;
    const matchQuery =
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.ticker.toLowerCase().includes(query.toLowerCase()) ||
      c.sector.toLowerCase().includes(query.toLowerCase());
    return matchSector && matchQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <DemoDataBadge label="Demo Corporate Coverage Universe" />
          <p className="text-sm text-taupe mt-2">
            Select any portfolio entity to update the executive dashboard, statements, and credit analytics.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-taupe-light" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by company or ticker..."
            className="w-full rounded-xl border border-sand bg-ivory-50 pl-10 pr-4 py-2 text-sm text-espresso placeholder:text-taupe-light focus:border-copper-400 focus:outline-none focus:ring-2 focus:ring-copper-200/60"
          />
        </div>
      </div>

      {/* Sector filter pills */}
      <div className="flex flex-wrap gap-2">
        {sectors.map((sector) => {
          const active = filterSector === sector;
          return (
            <button
              key={sector}
              type="button"
              onClick={() => setFilterSector(sector)}
              className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors border ${
                active
                  ? 'border-copper-300 text-copper-800 bg-copper-50 shadow-soft'
                  : 'border-sand bg-ivory-50 text-taupe hover:text-espresso hover:bg-ivory-200/60'
              }`}
            >
              {sector}
            </button>
          );
        })}
      </div>

      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((company) => {
          const isActive = company.id === selectedCompany.id;
          return (
            <StaggerItem key={company.id}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25, ease: LUXE_EASE }}
                className={`rounded-3xl card-surface p-6 transition-all ${
                  isActive
                    ? 'border-copper-400 ring-1 ring-copper-200/80 shadow-card-hover'
                    : 'hover:border-copper-300'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="h-11 w-11 rounded-2xl bg-copper-hero text-ivory-50 flex items-center justify-center shrink-0 shadow-soft">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-espresso truncate">
                          {company.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-taupe">
                        <span className="font-bold text-copper-700">{company.ticker}</span>
                        <span>·</span>
                        <span>{company.sector}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {company.headquarters}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="rounded-xl bg-copper-50 border border-copper-200 px-3 py-1 text-sm font-extrabold text-copper-800 shrink-0">
                    {company.creditRating}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-ivory-200/65 border border-sand/60 p-3.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                      Revenue
                    </p>
                    <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                      ₹{company.kpis.revenue.value} Cr
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                      Net Profit
                    </p>
                    <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                      ₹{company.kpis.netProfit.value} Cr
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                      Curr. Ratio
                    </p>
                    <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                      {company.kpis.currentRatio.value}x
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">
                      Debt/Equity
                    </p>
                    <p className="text-sm font-extrabold text-espresso tabular-nums mt-0.5">
                      {company.kpis.debtToEquity.value}x
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-espresso-700">
                      <ShieldCheck className="h-3.5 w-3.5 text-copper-600" />
                      Credit Health Score
                    </span>
                    <span className="font-extrabold text-espresso tabular-nums">
                      {company.healthScore} / 100 · {company.riskTier}
                    </span>
                  </div>
                  <AnimatedProgressBar value={company.healthScore} heightClass="h-2" />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-xs text-taupe">
                    Analyst: <strong className="text-espresso-700">{company.analyst}</strong>
                  </span>
                  <ActionButton
                    variant={isActive ? 'primary' : 'secondary'}
                    onClick={() => {
                      onSelectCompany(company.id);
                      onNavigate('overview');
                    }}
                    className="text-xs py-2 px-3.5"
                  >
                    {isActive ? 'Active Overview' : 'Open Dashboard'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </ActionButton>
                </div>
              </motion.div>
            </StaggerItem>
          );
        })}
      </StaggerGrid>
    </div>
  );
}

