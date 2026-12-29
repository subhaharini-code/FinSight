import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, FileText, ShieldAlert } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { formatCr } from '../../utils/threeStatements.js';

/**
 * Live interactive warm-ivory A4 preview mirroring the generated jsPDF document.
 * Powered by the exact same `reportPayload` object so preview & PDF numbers match 100%.
 */
export function ReportPreviewSheet({ payload }) {
  if (!payload || !payload.valid) {
    return (
      <div className="rounded-3xl card-surface p-10 text-center space-y-2">
        <ShieldAlert className="mx-auto h-8 w-8 text-ochre" />
        <p className="text-base font-bold text-espresso">Report Preview Unavailable</p>
        <p className="text-sm text-taupe max-w-md mx-auto">
          {payload?.error || 'Select a company with financial statement records.'}
        </p>
      </div>
    );
  }

  const { header, activeModel, ratioBundle, riskAssessment } = payload;

  return (
    <motion.div
      key={`${header.reportId}-${header.companyName}-${header.fiscalYear}`}
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: LUXE_EASE }}
      className="mx-auto max-w-4xl rounded-3xl border border-sand-dark/80 bg-[#FAF6F1] shadow-floating overflow-hidden"
    >
      {/* Simulated A4 Copper Header Banner */}
      <div className="bg-copper-hero px-6 sm:px-8 py-6 text-ivory-50 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-copper-100">
            FinSight • A4 Report Preview
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5 text-[10px] font-bold">
            <FileText className="h-3 w-3" />
            {payload.meta.estimatedPages}
          </span>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
          {header.reportTitle}
        </h3>
        <p className="text-xs sm:text-sm text-copper-100">
          {header.companyName} ({header.ticker}) · {header.fiscalYear} · Units: {header.currencyNote}
        </p>
        <div className="pt-1">
          <span className="inline-flex rounded-full bg-ivory-50 px-3 py-0.5 text-[10.5px] font-bold text-copper-800">
            {header.dataLabel}
          </span>
        </div>
      </div>

      {/* Metadata strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 sm:px-8 py-3.5 bg-ivory-50 border-b border-sand text-xs">
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-taupe">Industry</p>
          <p className="font-bold text-espresso truncate">{header.industry}</p>
        </div>
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-taupe">Location</p>
          <p className="font-bold text-espresso truncate">{header.location}</p>
        </div>
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-taupe">Incorporated</p>
          <p className="font-bold text-espresso">{header.incorporationYear}</p>
        </div>
        <div>
          <p className="text-[9.5px] font-bold uppercase tracking-wider text-taupe">Generated</p>
          <p className="font-bold text-espresso">{header.generatedDate}</p>
        </div>
      </div>

      {/* Body Preview Tailored to Report Type */}
      <div className="p-6 sm:p-8 space-y-6 text-sm">
        {header.reportId === 'executive-summary' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Revenue', val: activeModel.summary.revenue },
                { label: 'EBITDA', val: activeModel.summary.ebitda },
                { label: 'EBIT', val: activeModel.summary.ebit },
                { label: 'Net Profit', val: activeModel.summary.netProfit },
              ].map((k) => (
                <div key={k.label} className="rounded-xl bg-ivory-50 border border-sand p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">{k.label}</p>
                  <p className="text-base font-extrabold text-espresso tabular-nums mt-0.5">
                    {k.val !== null ? `₹${formatCr(k.val)} Cr` : 'Missing'}
                  </p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-ivory-50 border border-sand p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-copper-700">Key Findings</p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-roast leading-relaxed">
                {(payload.findings || []).map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          </>
        )}

        {header.reportId === 'financial-statements' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 border ${activeModel.balance.isBalanced ? 'bg-sage-soft text-sage border-sage-border' : 'bg-terracotta-soft text-terracotta border-terracotta-border'}`}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Balance Sheet: {activeModel.balance.isBalanced === true ? 'Balanced (0.00 diff)' : activeModel.balance.isBalanced === false ? `Unbalanced (${formatCr(activeModel.balance.balanceDiff)})` : 'Incomplete'}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 border ${activeModel.cashFlow.isCashReconciled ? 'bg-sage-soft text-sage border-sage-border' : 'bg-ochre-soft text-ochre border-ochre-border'}`}>
                Cash Flow: {activeModel.cashFlow.isCashReconciled === true ? 'Reconciled' : activeModel.cashFlow.isCashReconciled === false ? `Variance (${formatCr(activeModel.cashFlow.cashDiff)})` : 'Incomplete'}
              </span>
            </div>
            <div className="rounded-2xl border border-sand bg-ivory-50 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-ivory-200 border-b border-sand font-bold text-taupe uppercase">
                  <tr><th className="py-2 px-4">Key Subtotal</th><th className="py-2 px-4 text-right">INR Cr</th></tr>
                </thead>
                <tbody className="divide-y divide-ivory-300">
                  {[
                    ['Revenue', activeModel.income.lines.revenue],
                    ['Gross Profit', activeModel.income.lines.grossProfit],
                    ['EBITDA', activeModel.income.lines.ebitda],
                    ['Net Profit (PAT)', activeModel.income.lines.pat],
                    ['Total Assets', activeModel.balance.lines.totalAssets],
                    ['Total Liabilities & Equity', activeModel.balance.lines.totalLiabilitiesAndEquity],
                    ['Operating Cash Flow', activeModel.cashFlow.lines.ocf],
                    ['Closing Cash', activeModel.cashFlow.lines.closingCash],
                  ].map(([lbl, v]) => (
                    <tr key={lbl}>
                      <td className="py-2 px-4 font-semibold text-espresso">{lbl}</td>
                      <td className="py-2 px-4 text-right tabular-nums font-bold text-espresso">
                        {v !== null && v !== undefined ? formatCr(v) : 'Missing'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {header.reportId === 'ratio-analysis' && (
          <div className="rounded-2xl border border-sand bg-ivory-50 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[460px]">
              <thead className="bg-ivory-200 border-b border-sand font-bold text-taupe uppercase">
                <tr>
                  <th className="py-2 px-4">Ratio (All 17 Included in PDF)</th>
                  <th className="py-2 px-3 text-right">Value</th>
                  <th className="py-2 px-3 text-right">YoY</th>
                  <th className="py-2 px-4 text-right">Guideline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300">
                {(ratioBundle?.ratios || []).slice(0, 10).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 px-4 font-semibold text-espresso">{r.name}</td>
                    <td className="py-2 px-3 text-right tabular-nums font-bold">{r.formatted}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-taupe">{r.yoyFormatted}</td>
                    <td className="py-2 px-4 text-right">{r.healthLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-4 py-2 text-[11px] text-taupe bg-ivory-200/50">
              Preview shows first 10 ratios; full PDF includes all 17 ratios, formulas, assumptions &amp; methodology.
            </p>
          </div>
        )}

        {header.reportId === 'credit-risk' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ivory-50 border border-sand p-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-taupe">Composite Score (Higher = Riskier)</p>
                <p className="text-3xl font-extrabold text-espresso tabular-nums">
                  {riskAssessment?.overallScore !== null ? `${riskAssessment.overallScore} / 100` : 'N/A'}
                </p>
              </div>
              <span className="rounded-full bg-copper-50 border border-copper-200 px-3.5 py-1 text-xs font-extrabold text-copper-800">
                {riskAssessment?.classification?.label}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(riskAssessment?.categories || []).map((c) => (
                <div key={c.id} className="rounded-xl bg-ivory-50 border border-sand px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-espresso">{c.label} ({c.weightPct}%)</span>
                  <span className="font-extrabold tabular-nums text-copper-700">
                    {c.score !== null ? `${c.score}/100` : 'N/A'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {header.reportId === 'scenario-comparison' && (
          <div className="rounded-2xl border border-sand bg-ivory-50 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[520px]">
              <thead className="bg-ivory-200 border-b border-sand font-bold text-taupe uppercase">
                <tr>
                  <th className="py-2.5 px-4">Scenario</th>
                  <th className="py-2.5 px-3 text-right">Revenue</th>
                  <th className="py-2.5 px-3 text-right">PAT</th>
                  <th className="py-2.5 px-4 text-right">Risk Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-300">
                {(payload.scenarios || []).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-4 font-bold text-espresso">{s.label}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {s.result?.supported ? formatCr(s.result.simulatedModel.income.lines.revenue) : 'N/A'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-bold">
                      {s.result?.supported ? formatCr(s.result.simulatedModel.income.lines.pat) : 'N/A'}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums">
                      {s.result?.supported && s.result.simulatedRisk.overallScore !== null
                        ? `${s.result.simulatedRisk.overallScore}/100`
                        : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Filename & Disclaimer Footer inside preview */}
        <div className="pt-3 border-t border-sand flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-taupe">
          <span className="font-mono text-espresso-700 truncate">File: {header.filename}</span>
          <span>Educational / Unaudited • PDF includes vector charts &amp; page numbering</span>
        </div>
      </div>
    </motion.div>
  );
}
