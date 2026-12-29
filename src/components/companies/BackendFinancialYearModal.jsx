// Warm Luxury Fintech Financial Year Metadata Modal for Authenticated PostgreSQL Mode (Phase 8C.4)
// Matches backend `backend/app/schemas/financial_year.py` exactly:
//   fiscal_year, optional start_date, optional end_date, currency
// Never fabricates or auto-creates financial statement records.

import React, { useEffect, useRef, useState } from 'react';
import { Calendar, RefreshCw, ShieldCheck } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';
import { validateBackendFinancialYearForm } from '../../services/financialYearMapper.js';

const CURRENCY_SUGGESTIONS = ['INR_CR', 'INR', 'INR_LAKH', 'USD', 'USD_M', 'EUR', 'GBP'];

export function BackendFinancialYearModal({
  open,
  onClose,
  companyName,
  existingYears = [],
  initialRecord = null,
  onSubmit,
}) {
  const isEditing = Boolean(initialRecord);
  const [values, setValues] = useState({
    fiscalYear: 'FY 2025-26',
    startDate: '',
    endDate: '',
    currency: 'INR_CR',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const lockRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    if (initialRecord) {
      setValues({
        fiscalYear: initialRecord.fiscalYear || initialRecord.year || '',
        startDate: initialRecord.startDate || '',
        endDate: initialRecord.endDate || '',
        currency: initialRecord.currency || 'INR_CR',
      });
    } else {
      setValues({
        fiscalYear: 'FY 2025-26',
        startDate: '',
        endDate: '',
        currency: 'INR_CR',
      });
    }
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(false);
    lockRef.current = false;
  }, [open, initialRecord]);

  const handleChange = (field, val) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockRef.current || isSubmitting) return;

    const validationErrors = validateBackendFinancialYearForm(
      values,
      existingYears,
      initialRecord?.id ?? null
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    lockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit?.(values, initialRecord);
      onClose?.();
    } catch (err) {
      if (err?.fieldErrors && typeof err.fieldErrors === 'object') {
        const mapped = {};
        if (err.fieldErrors.fiscal_year) mapped.fiscalYear = err.fieldErrors.fiscal_year;
        if (err.fieldErrors.start_date) mapped.startDate = err.fieldErrors.start_date;
        if (err.fieldErrors.end_date) mapped.endDate = err.fieldErrors.end_date;
        if (err.fieldErrors.currency) mapped.currency = err.fieldErrors.currency;
        setErrors((prev) => ({ ...prev, ...mapped }));
      }
      setSubmitError(err?.message || 'Unable to save financial year. Please try again.');
    } finally {
      lockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-xl border bg-ivory-50 px-3.5 py-2.5 text-sm text-espresso placeholder:text-taupe-light focus:outline-none focus:ring-2 transition-all ${
      errors[field]
        ? 'border-terracotta focus:border-terracotta focus:ring-terracotta-border/60'
        : 'border-sand focus:border-copper-400 focus:ring-copper-200/60'
    }`;

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      title={
        isEditing
          ? `Edit Financial Year — ${initialRecord.fiscalYear || initialRecord.year}`
          : 'Add Financial Year (PostgreSQL)'
      }
      subtitle={`Create or update a reporting period for ${companyName}. Dates are optional but must be provided together.`}
      icon={Calendar}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="rounded-2xl border border-copper-200/80 bg-copper-50/70 p-3 flex items-start gap-2.5 text-xs text-espresso-700">
          <ShieldCheck className="h-4 w-4 text-copper-700 shrink-0 mt-0.5" />
          <p>
            Saves financial-year metadata only to PostgreSQL. No default statement values are fabricated or created automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Fiscal Year <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={values.fiscalYear}
              onChange={(e) => handleChange('fiscalYear', e.target.value)}
              placeholder="e.g., FY 2025-26"
              disabled={isSubmitting}
              className={inputClass('fiscalYear')}
            />
            {errors.fiscalYear ? (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.fiscalYear}</p>
            ) : (
              <p className="mt-1 text-[10.5px] text-taupe">Format: FY 2025-26 or FY 2025</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Currency / Unit <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              list="finsight-currency-options"
              value={values.currency}
              onChange={(e) => handleChange('currency', e.target.value.toUpperCase())}
              placeholder="INR_CR"
              disabled={isSubmitting}
              className={inputClass('currency')}
            />
            <datalist id="finsight-currency-options">
              {CURRENCY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {errors.currency ? (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.currency}</p>
            ) : (
              <p className="mt-1 text-[10.5px] text-taupe">e.g., INR_CR, USD_M, EUR</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Start Date <span className="text-taupe-light font-normal normal-case">(optional)</span>
            </label>
            <input
              type="date"
              value={values.startDate}
              onChange={(e) => handleChange('startDate', e.target.value)}
              disabled={isSubmitting}
              className={inputClass('startDate')}
            />
            {errors.startDate && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.startDate}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              End Date <span className="text-taupe-light font-normal normal-case">(optional)</span>
            </label>
            <input
              type="date"
              value={values.endDate}
              onChange={(e) => handleChange('endDate', e.target.value)}
              disabled={isSubmitting}
              className={inputClass('endDate')}
            />
            {errors.endDate && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.endDate}</p>
            )}
          </div>
        </div>

        {submitError && (
          <div className="rounded-xl border border-terracotta-border bg-terracotta-soft px-3.5 py-2.5 text-xs font-semibold text-terracotta">
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              'Update Financial Year'
            ) : (
              'Save Financial Year'
            )}
          </ActionButton>
        </div>
      </form>
    </Modal>
  );
}
