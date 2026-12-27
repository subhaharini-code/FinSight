import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';
import {
  EMPTY_FINANCIAL_VALUES,
  FINANCIAL_FIELDS,
  round,
  validateFinancialYearForm,
} from '../../utils/financialMetrics.js';

const GROUPS = ['Income Statement', 'Balance Sheet', 'Liquidity & Debt'];

export function FinancialYearFormModal({
  open,
  onClose,
  companyName,
  existingYears = [],
  initialRecord = null,
  onSubmit,
}) {
  const isEditing = Boolean(initialRecord);
  const [values, setValues] = useState({ year: '', ...EMPTY_FINANCIAL_VALUES });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initialRecord) {
      const next = { year: initialRecord.year || '' };
      FINANCIAL_FIELDS.forEach((f) => {
        next[f.key] = initialRecord[f.key] ?? '';
      });
      setValues(next);
    } else {
      setValues({ year: 'FY 2025–26', ...EMPTY_FINANCIAL_VALUES });
    }
    setErrors({});
  }, [open, initialRecord]);

  const handleChange = (key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  // Live preview metrics while typing
  const preview = useMemo(() => {
    const rev = Number(values.revenue);
    const ebitda = Number(values.ebitda);
    const dep = Number(values.depreciation);
    const intr = Number(values.interestExpense);
    const tax = Number(values.taxExpense);
    const ca = Number(values.currentAssets);
    const cl = Number(values.currentLiabilities);
    const debt = Number(values.totalDebt);
    const eq = Number(values.shareholdersEquity);

    const netProfit =
      Number.isFinite(ebitda) && Number.isFinite(dep) && Number.isFinite(intr) && Number.isFinite(tax)
        ? round(ebitda - dep - intr - tax, 1)
        : null;
    const currentRatio =
      Number.isFinite(ca) && Number.isFinite(cl) && cl > 0 ? round(ca / cl, 2) : null;
    const debtToEquity =
      Number.isFinite(debt) && Number.isFinite(eq) && eq > 0 ? round(debt / eq, 2) : null;
    const ebitdaMargin =
      Number.isFinite(ebitda) && Number.isFinite(rev) && rev > 0 ? round((ebitda / rev) * 100, 1) : null;

    return { netProfit, currentRatio, debtToEquity, ebitdaMargin };
  }, [values]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateFinancialYearForm(
      values,
      existingYears,
      initialRecord?.year || null
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSubmit?.(values, initialRecord?.year || null);
    onClose?.();
  };

  const inputClass = (key) =>
    `w-full rounded-xl border bg-ivory-50 px-3 py-2 text-sm tabular-nums text-espresso placeholder:text-taupe-light focus:outline-none focus:ring-2 transition-all ${
      errors[key]
        ? 'border-terracotta focus:border-terracotta focus:ring-terracotta-border/60'
        : 'border-sand focus:border-copper-400 focus:ring-copper-200/60'
    }`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit Financial Year — ${initialRecord.year}` : 'Add Financial Year Data'}
      subtitle={`Annual figures for ${companyName} in ₹ Crores (Cr). All 14 fields are validated before saving.`}
      icon={FileSpreadsheet}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Year + live preview strip */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Financial Year <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={values.year}
              onChange={(e) => handleChange('year', e.target.value)}
              placeholder="e.g., FY 2025–26"
              className={inputClass('year')}
            />
            {errors.year && <p className="mt-1 text-xs font-medium text-terracotta">{errors.year}</p>}
          </div>

          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-2xl bg-copper-50/75 border border-copper-200/80 p-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">
                Est. PAT
              </p>
              <p className="text-sm font-extrabold text-espresso tabular-nums">
                {preview.netProfit !== null ? `₹${preview.netProfit} Cr` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">
                EBITDA %
              </p>
              <p className="text-sm font-extrabold text-espresso tabular-nums">
                {preview.ebitdaMargin !== null ? `${preview.ebitdaMargin}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">
                Curr. Ratio
              </p>
              <p className="text-sm font-extrabold text-espresso tabular-nums">
                {preview.currentRatio !== null ? `${preview.currentRatio}x` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">
                Debt/Equity
              </p>
              <p className="text-sm font-extrabold text-espresso tabular-nums">
                {preview.debtToEquity !== null ? `${preview.debtToEquity}x` : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Grouped 14 fields */}
        {GROUPS.map((group) => {
          const groupFields = FINANCIAL_FIELDS.filter((f) => f.group === group);
          return (
            <div key={group} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-copper-500" />
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-espresso-700">
                  {group}
                </h3>
                <div className="flex-1 h-px bg-ivory-300" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {groupFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11.5px] font-bold text-espresso-700 mb-1">
                      {field.label} <span className="text-terracotta">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={values[field.key]}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className={inputClass(field.key)}
                    />
                    {errors[field.key] ? (
                      <p className="mt-1 text-[11px] font-medium text-terracotta">
                        {errors[field.key]}
                      </p>
                    ) : (
                      <p className="mt-1 text-[10.5px] text-taupe">{field.help}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {Object.keys(errors).length > 0 && (
          <div className="rounded-xl bg-terracotta-soft border border-terracotta-border px-4 py-2.5 text-xs font-semibold text-terracotta">
            Please resolve {Object.keys(errors).length} validation issue(s) above before saving.
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose}>
            Cancel
          </ActionButton>
          <ActionButton type="submit">
            {isEditing ? 'Update Financial Year' : 'Save Financial Year'}
          </ActionButton>
        </div>
      </form>
    </Modal>
  );
}

