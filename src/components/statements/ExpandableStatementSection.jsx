import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calculator, ChevronDown, PenLine } from 'lucide-react';
import { LUXE_EASE } from '../common/MotionPrimitives.jsx';
import { formatCr, pctChangeStrict } from '../../utils/threeStatements.js';

/**
 * Expandable animated section inside the multi-year Three Financial Statements table.
 * Distinguishes Manual Input, Calculated Subtotal, and Missing Value visually.
 */
export function ExpandableStatementSection({
  title,
  badge,
  rows = [],
  columns = [],
  defaultOpen = true,
  accentSubtotal = false,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-ivory-300/90 last:border-b-0">
      {/* Section Header */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-ivory-200/55 hover:bg-ivory-200/90 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <motion.span
            animate={{ rotate: open ? 0 : -90 }}
            transition={{ duration: 0.22 }}
            className="text-copper-600 shrink-0"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
          <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-espresso truncate">
            {title}
          </span>
          {badge && (
            <span className="rounded-full bg-copper-50 border border-copper-200/70 px-2 py-0.5 text-[10px] font-bold text-copper-700">
              {badge}
            </span>
          )}
        </div>
        <span className="text-[11px] font-semibold text-taupe shrink-0">
          {open ? 'Hide' : 'Expand'} · {rows.length} row(s)
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="section-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: LUXE_EASE }}
            className="overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[660px]">
                <tbody className="divide-y divide-ivory-300/65 text-sm">
                  {rows.map((row, rIdx) => {
                    const values = row.values || [];
                    const lastVal = values[values.length - 1];
                    const prevVal = values.length >= 2 ? values[values.length - 2] : null;
                    const yoy = pctChangeStrict(lastVal, prevVal);
                    const isCalc = row.kind === 'calculated' || row.kind === 'total';
                    const isTotal = row.kind === 'total';
                    const isAnyMissing = values.some((v) => v === null || v === undefined);

                    return (
                      <motion.tr
                        key={row.label}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.24, delay: rIdx * 0.025, ease: LUXE_EASE }}
                        className={`group transition-colors ${
                          isTotal
                            ? accentSubtotal
                              ? 'bg-copper-100/65 font-extrabold border-t border-copper-300/80'
                              : 'bg-copper-50/75 font-extrabold border-t border-copper-200/80'
                            : isCalc
                            ? 'bg-ivory-200/45 font-bold'
                            : 'hover:bg-ivory-200/40'
                        }`}
                      >
                        {/* Label + source pill */}
                        <td className="py-3 px-6 w-[40%]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`${
                                isTotal
                                  ? 'text-espresso font-extrabold'
                                  : isCalc
                                  ? 'text-espresso font-bold'
                                  : 'text-espresso-700 font-medium pl-2'
                              }`}
                            >
                              {row.label}
                            </span>

                            {row.kind === 'calculated' || row.kind === 'total' ? (
                              <span
                                title={row.formula || 'Derived by accounting formula'}
                                className="inline-flex items-center gap-1 rounded-md bg-copper-50 border border-copper-200/80 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-copper-700"
                              >
                                <Calculator className="h-2.5 w-2.5" />
                                Calc
                              </span>
                            ) : isAnyMissing ? (
                              <span className="inline-flex items-center rounded-md border border-dashed border-ochre-border bg-ochre-soft px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-ochre">
                                Missing
                              </span>
                            ) : (
                              <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 rounded-md bg-ivory-200 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-taupe">
                                <PenLine className="h-2.5 w-2.5" />
                                Input
                              </span>
                            )}
                          </div>
                          {row.formula && (
                            <p className="text-[10.5px] text-taupe font-normal mt-0.5 pl-0">
                              {row.formula}
                            </p>
                          )}
                        </td>

                        {/* Year columns */}
                        {values.map((val, cIdx) => (
                          <td
                            key={`${row.label}-${columns[cIdx]}`}
                            className={`py-3 px-4 text-right tabular-nums whitespace-nowrap ${
                              val === null || val === undefined
                                ? 'text-ochre text-xs italic font-semibold'
                                : cIdx === values.length - 1
                                ? isTotal
                                  ? 'text-copper-800 font-extrabold'
                                  : 'text-espresso font-bold'
                                : 'text-taupe-dark'
                            }`}
                          >
                            {val === null || val === undefined
                              ? 'Missing'
                              : val === 0
                              ? '0.0'
                              : formatCr(val)}
                          </td>
                        ))}

                        {/* YoY column */}
                        <td className="py-3 px-6 text-right w-[120px]">
                          {yoy === null ? (
                            <span className="inline-flex rounded-full bg-ivory-200 px-2.5 py-0.5 text-[11px] font-semibold text-taupe">
                              —
                            </span>
                          ) : (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                                yoy >= 0
                                  ? 'bg-sage-soft text-sage'
                                  : 'bg-ochre-soft text-ochre'
                              }`}
                            >
                              {yoy > 0 ? `+${yoy.toFixed(1)}%` : `${yoy.toFixed(1)}%`}
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
