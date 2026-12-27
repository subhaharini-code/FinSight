import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileSpreadsheet } from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { LUXE_EASE } from '../components/common/MotionPrimitives.jsx';

const TABS = [
  { id: 'income', label: 'Income Statement' },
  { id: 'balance', label: 'Balance Sheet' },
  { id: 'cashflow', label: 'Cash Flow' },
];

export function FinancialStatementsPage({ companies, selectedCompany, onSelectCompany }) {
  const [activeTab, setActiveTab] = useState('income');
  const rows = selectedCompany.statements[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <DemoDataBadge label="Illustrative Audited Statements (₹ Crores)" />
          <p className="text-sm text-taupe mt-2">
            Three-year comparative financial statements for{' '}
            <strong className="text-espresso">{selectedCompany.name}</strong>.
          </p>
        </div>
        <CompanySelector
          companies={companies}
          selectedCompany={selectedCompany}
          onSelect={onSelectCompany}
        />
      </div>

      <div className="rounded-3xl card-surface overflow-hidden">
        {/* Tabs Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 sm:px-6 pt-5 pb-4 border-b border-sand/70">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-copper-50 border border-copper-200/70 flex items-center justify-center text-copper-600">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-espresso">
                {TABS.find((t) => t.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-taupe">Values in ₹ Crores · Consolidated Demo Format</p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-ivory-200 p-1 border border-sand/70 self-start overflow-x-auto max-w-full">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="statementTabPill"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-ivory-200/70 border-b border-sand/70 text-[11px] font-bold uppercase tracking-[0.12em] text-taupe">
                <th className="py-3.5 px-6">Line Item</th>
                <th className="py-3.5 px-4 text-right">FY 2023–24</th>
                <th className="py-3.5 px-4 text-right">FY 2024–25</th>
                <th className="py-3.5 px-4 text-right">FY 2025–26</th>
                <th className="py-3.5 px-6 text-right">YoY Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-300/80 text-sm">
              {rows.map((row, idx) => {
                const positiveChange = row.change.startsWith('+');
                return (
                  <motion.tr
                    key={`${activeTab}-${row.item}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.035, ease: LUXE_EASE }}
                    className={`transition-colors hover:bg-ivory-200/50 ${
                      row.highlight ? 'bg-copper-50/55 font-bold' : ''
                    }`}
                  >
                    <td
                      className={`py-3.5 px-6 ${
                        row.highlight ? 'text-espresso font-bold' : 'text-espresso-700 font-medium'
                      }`}
                    >
                      {row.item}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-taupe-dark">
                      {row.fy24}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-taupe-dark">
                      {row.fy25}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-espresso">
                      {row.fy26}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                          positiveChange
                            ? 'bg-sage-soft text-sage'
                            : 'bg-ochre-soft text-ochre'
                        }`}
                      >
                        {row.change}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

