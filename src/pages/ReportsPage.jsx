import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Download, FileText } from 'lucide-react';
import { REPORTS_LIBRARY } from '../data/mockData.js';
import { DemoDataBadge } from '../components/common/DemoDataBadge.jsx';
import { ActionButton, LUXE_EASE } from '../components/common/MotionPrimitives.jsx';

export function ReportsPage() {
  const [notice, setNotice] = useState(null);

  const handleDownloadDemo = (report) => {
    setNotice(`Demo preview queued: "${report.title}" (${report.format}). Backend export arrives in Phase 2.`);
    setTimeout(() => setNotice(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <DemoDataBadge label="Illustrative Reports Library" />
          <p className="text-sm text-taupe mt-2">
            Pre-generated credit memos, diagnostic packs, and underwriting decks for review.
          </p>
        </div>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2.5 rounded-2xl border border-sage-border bg-sage-soft px-4 py-3 text-xs sm:text-sm font-semibold text-sage"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {REPORTS_LIBRARY.map((report, idx) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.06, ease: LUXE_EASE }}
            whileHover={{ y: -3 }}
            className="rounded-3xl card-surface p-6 flex flex-col justify-between hover:border-copper-300 transition-all"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-copper-50 border border-copper-200/70 text-copper-600 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-ivory-200 px-2 py-0.5 text-[10px] font-bold text-espresso-700">
                    {report.format}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      report.status === 'Finalized'
                        ? 'bg-sage-soft text-sage border-sage-border'
                        : 'bg-ochre-soft text-ochre border-ochre-border'
                    }`}
                  >
                    {report.status}
                  </span>
                </div>
              </div>

              <h3 className="mt-4 text-base font-bold text-espresso leading-snug">
                {report.title}
              </h3>
              <p className="mt-1.5 text-xs text-taupe">
                {report.type} · {report.company} · {report.date} · {report.size}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-ivory-300 flex justify-end">
              <ActionButton
                variant="secondary"
                onClick={() => handleDownloadDemo(report)}
                className="text-xs py-2 px-3.5"
              >
                <Download className="h-3.5 w-3.5" />
                Preview Export
              </ActionButton>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

