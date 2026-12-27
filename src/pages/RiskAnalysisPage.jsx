import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import {
  AnimatedProgressBar,
  LUXE_EASE,
  StaggerGrid,
  StaggerItem,
} from '../components/common/MotionPrimitives.jsx';

export function RiskAnalysisPage({ companies, selectedCompany, onSelectCompany }) {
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
          <h3 className="text-base font-bold text-espresso">No credit risk score available yet</h3>
          <p className="text-sm text-taupe">
            Add annual financial data for this company to generate its composite health score, Altman Z-Score, and risk factor breakdown.
          </p>
        </div>
      </div>
    );
  }

  const levelStyle = (level) => {
    if (level === 'Low') return 'bg-sage-soft text-sage border-sage-border';
    if (level === 'Elevated') return 'bg-terracotta-soft text-terracotta border-terracotta-border';
    return 'bg-ochre-soft text-ochre border-ochre-border';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <DemoDataBadge label="Illustrative Credit Risk Framework" />
          <p className="text-sm text-taupe mt-2">
            Qualitative and quantitative risk vectors for{' '}
            <strong className="text-espresso">{selectedCompany.name}</strong>.
          </p>
        </div>
        <CompanySelector
          companies={companies}
          selectedCompany={selectedCompany}
          onSelect={onSelectCompany}
        />
      </div>

      {/* Hero Risk Summary Strip */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXE_EASE }}
        className="rounded-3xl bg-copper-hero p-6 sm:p-7 text-ivory-50 shadow-copper relative overflow-hidden"
      >
        <svg
          className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-20"
          viewBox="0 0 400 200"
          fill="none"
          preserveAspectRatio="none"
        >
          <path d="M0 160 C90 70, 170 180, 270 90 C320 45, 365 75, 400 20" stroke="#FFF3E6" strokeWidth="2.5" />
          <path d="M0 185 C100 100, 190 190, 290 115 C340 75, 375 95, 400 45" stroke="#FFF3E6" strokeWidth="1.4" />
        </svg>
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-copper-100">
              Internal Rating
            </p>
            <p className="font-display text-4xl font-bold mt-1">{selectedCompany.creditRating}</p>
            <p className="text-xs text-copper-100 mt-1">{selectedCompany.outlook} Outlook</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-copper-100">
              Health Score
            </p>
            <p className="text-3xl font-extrabold tabular-nums mt-1.5">
              {selectedCompany.healthScore} / 100
            </p>
            <p className="text-xs text-copper-100 mt-1">{selectedCompany.riskTier}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-copper-100">
              Est. 1-Year PD
            </p>
            <p className="text-3xl font-extrabold tabular-nums mt-1.5">{selectedCompany.pdEstimate}</p>
            <p className="text-xs text-copper-100 mt-1">Demo heuristic estimate</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-copper-100">
              Altman Z-Score
            </p>
            <p className="text-3xl font-extrabold tabular-nums mt-1.5">{selectedCompany.altmanZ}</p>
            <p className="text-xs text-copper-100 mt-1">
              {selectedCompany.altmanZ >= 2.99 ? 'Safe Zone (> 2.99)' : 'Grey Zone (1.81 – 2.99)'}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Risk Factors Grid */}
      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {selectedCompany.riskFactors.map((factor, idx) => (
          <StaggerItem key={factor.category}>
            <div className="rounded-3xl card-surface p-6 h-full hover:border-copper-300 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center ${levelStyle(
                      factor.level
                    )}`}
                  >
                    {factor.level === 'Low' ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : factor.level === 'Elevated' ? (
                      <ShieldAlert className="h-5 w-5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-espresso">{factor.category}</h3>
                    <p className="text-xs text-taupe">Exposure Index</p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${levelStyle(
                    factor.level
                  )}`}
                >
                  {factor.level}
                </span>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-taupe font-medium">Relative Severity</span>
                  <span className="font-extrabold text-espresso tabular-nums">
                    {factor.score} / {factor.max}
                  </span>
                </div>
                <AnimatedProgressBar
                  value={factor.score}
                  delay={0.1 + idx * 0.08}
                  barClassName={
                    factor.level === 'Low'
                      ? 'bg-gradient-to-r from-[#579674] to-[#2F6F4E]'
                      : factor.level === 'Elevated'
                      ? 'bg-gradient-to-r from-[#D26656] to-[#B13D2E]'
                      : 'bg-gradient-to-r from-[#E0A74F] to-[#B47619]'
                  }
                />
              </div>

              <p className="mt-4 text-xs sm:text-sm text-roast leading-relaxed bg-ivory-200/60 rounded-xl p-3 border border-sand/50">
                {factor.driver}
              </p>
            </div>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}

