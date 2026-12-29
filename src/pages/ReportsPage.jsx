import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Gauge,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { CompanySelector } from '../components/common/CompanySelector.jsx';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { ActionButton, LUXE_EASE } from '../components/common/MotionPrimitives.jsx';
import { ReportPreviewSheet } from '../components/reports/ReportPreviewSheet.jsx';
import { REPORT_TYPES, buildReportPayload } from '../utils/reports/reportDataBuilder.js';
import { downloadReportPdf, generateReportPdfDocument } from '../utils/reports/pdfGenerator.js';
import { loadSavedScenarios } from '../services/scenarioRepository.js';

const TYPE_ICONS = {
  'executive-summary': FileText,
  'financial-statements': FileSpreadsheet,
  'ratio-analysis': Gauge,
  'credit-risk': ShieldAlert,
  'scenario-comparison': BarChart3,
};

export function ReportsPage({ companies = [], selectedCompany, onSelectCompany }) {
  const [reportType, setReportType] = useState('executive-summary');
  const [selectedYear, setSelectedYear] = useState('');
  const [status, setStatus] = useState({ state: 'idle', message: '', filename: '', pageCount: 0 });
  const [generatedOnce, setGeneratedOnce] = useState(null);

  const yearLabels = useMemo(
    () => (selectedCompany?.threeStatements || []).map((m) => m.year),
    [selectedCompany?.threeStatements]
  );

  useEffect(() => {
    if (yearLabels.length > 0 && !yearLabels.includes(selectedYear)) {
      setSelectedYear(yearLabels[yearLabels.length - 1]);
    } else if (yearLabels.length === 0) {
      setSelectedYear('');
    }
    setGeneratedOnce(null);
    setStatus({ state: 'idle', message: '', filename: '', pageCount: 0 });
  }, [selectedCompany?.id, yearLabels.join('|')]);

  useEffect(() => {
    setGeneratedOnce(null);
    setStatus({ state: 'idle', message: '', filename: '', pageCount: 0 });
  }, [reportType, selectedYear]);

  const savedScenarios = useMemo(() => loadSavedScenarios(), [selectedCompany?.id, reportType]);

  const payload = useMemo(
    () =>
      buildReportPayload({
        company: selectedCompany,
        year: selectedYear,
        reportType,
        savedScenarios,
      }),
    [selectedCompany, selectedYear, reportType, savedScenarios]
  );

  const handleGenerate = async () => {
    if (!payload.valid) {
      setStatus({ state: 'error', message: payload.error, filename: '', pageCount: 0 });
      return;
    }
    setStatus({ state: 'loading', message: 'Composing multi-page A4 PDF report…', filename: '', pageCount: 0 });
    try {
      await new Promise((res) => setTimeout(res, 220));
      const { filename, pageCount } = generateReportPdfDocument(payload);
      setGeneratedOnce({ filename, pageCount });
      setStatus({
        state: 'ready',
        message: `Generated ${pageCount}-page A4 PDF ready to download.`,
        filename,
        pageCount,
      });
    } catch (err) {
      setStatus({
        state: 'error',
        message: err?.message || 'Failed to generate PDF report.',
        filename: '',
        pageCount: 0,
      });
    }
  };

  const handleDownload = async () => {
    if (!payload.valid) return;
    setStatus({ state: 'loading', message: 'Preparing PDF download…', filename: '', pageCount: 0 });
    try {
      await new Promise((res) => setTimeout(res, 150));
      const res = downloadReportPdf(payload);
      setGeneratedOnce({ filename: res.filename, pageCount: res.pageCount });
      setStatus({
        state: 'success',
        message: `Downloaded ${res.filename} (${res.pageCount} pages, ${Math.round(res.sizeBytes / 1024)} KB).`,
        filename: res.filename,
        pageCount: res.pageCount,
      });
    } catch (err) {
      setStatus({
        state: 'error',
        message: err?.message || 'Could not download PDF file.',
        filename: '',
        pageCount: 0,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: LUXE_EASE }}
        className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <DemoDataBadge label="Client-Side A4 PDF Engine · jsPDF" />
            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-200 border border-sand px-2.5 py-0.5 text-[11px] font-bold text-espresso-700">
              <Sparkles className="h-3 w-3 text-copper-600" />
              Phase 7 · 5 Report Types
            </span>
          </div>
          <p className="text-sm text-taupe">
            Preview and export executive-grade, multi-page A4 corporate financial reports directly in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CompanySelector
            companies={companies}
            selectedCompany={selectedCompany}
            onSelect={onSelectCompany}
          />
        </div>
      </motion.section>

      {/* Report Type Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
        {REPORT_TYPES.map((rt, idx) => {
          const Icon = TYPE_ICONS[rt.id] || FileText;
          const active = reportType === rt.id;
          return (
            <motion.button
              key={rt.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.32, ease: LUXE_EASE }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setReportType(rt.id)}
              className={`relative text-left rounded-2xl p-4 border transition-all ${
                active
                  ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-copper'
                  : 'card-surface hover:border-copper-300 text-espresso'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    active ? 'bg-white/20 text-ivory-50' : 'bg-copper-50 border border-copper-200 text-copper-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${
                    active ? 'bg-white/20 text-ivory-50' : 'bg-ivory-200 text-taupe'
                  }`}
                >
                  {rt.estimatedPages}
                </span>
              </div>
              <p className="text-xs font-extrabold leading-snug">{rt.label}</p>
              <p className={`mt-1 text-[11px] leading-snug line-clamp-2 ${active ? 'text-copper-100' : 'text-taupe'}`}>
                {rt.description}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Controls Strip: FY Selector + Generate & Download Actions */}
      <div className="rounded-2xl card-surface p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-taupe mr-1">
            <Calendar className="h-3.5 w-3.5 text-copper-600" />
            Reporting FY:
          </span>
          {yearLabels.length === 0 ? (
            <span className="text-xs font-semibold text-ochre italic">No FY records available</span>
          ) : (
            yearLabels.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`rounded-full px-3 py-1 text-xs font-bold border transition-all ${
                  selectedYear === yr
                    ? 'bg-copper-hero border-copper-600 text-ivory-50 shadow-soft'
                    : 'bg-ivory-50 border-sand text-taupe hover:border-copper-300'
                }`}
              >
                {yr}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ActionButton
            variant="secondary"
            onClick={handleGenerate}
            disabled={!payload.valid || status.state === 'loading'}
            className={!payload.valid || status.state === 'loading' ? 'opacity-50 pointer-events-none' : ''}
          >
            {status.state === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Generate PDF
          </ActionButton>
          <ActionButton
            onClick={handleDownload}
            disabled={!payload.valid || status.state === 'loading'}
            className={!payload.valid || status.state === 'loading' ? 'opacity-50 pointer-events-none' : ''}
          >
            <Download className="h-4 w-4" />
            Download PDF
          </ActionButton>
        </div>
      </div>

      {/* Status Toast/Banner */}
      <AnimatePresence>
        {status.state !== 'idle' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
              status.state === 'error'
                ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                : status.state === 'loading'
                ? 'bg-copper-50 border-copper-200 text-copper-800'
                : 'bg-sage-soft border-sage-border text-sage'
            }`}
          >
            {status.state === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : status.state === 'loading' ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{status.message}</span>
            {generatedOnce && status.state === 'ready' && (
              <span className="ml-auto hidden sm:inline font-mono text-[11px] opacity-80">
                {generatedOnce.filename}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Report Preview Sheet */}
      <ReportPreviewSheet payload={payload} />
    </div>
  );
}
