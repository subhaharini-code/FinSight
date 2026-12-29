import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton, LUXE_EASE } from '../common/MotionPrimitives.jsx';
import {
  THREE_STATEMENT_FIELD_DEFS,
  buildThreeStatementModel,
  createEmptyThreeStatementForm,
  extractRawThreeStatement,
  formatCr,
  validateThreeStatementEditor,
} from '../../utils/threeStatements.js';

const EDITOR_TABS = [
  { id: 'income', label: 'Income Statement' },
  { id: 'balance', label: 'Balance Sheet' },
  { id: 'cashFlow', label: 'Cash Flow' },
];

export function ThreeStatementEditorModal({
  open,
  onClose,
  companyName,
  existingYears = [],
  initialYearRecord = null,
  priorClosingCash = null,
  onSave,
  persistenceMode = 'demo',
}) {
  const isEditing = Boolean(initialYearRecord);
  const [tab, setTab] = useState('income');
  const [form, setForm] = useState(() => createEmptyThreeStatementForm());
  const [errors, setErrors] = useState({ income: {}, balance: {}, cashFlow: {} });
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const lockRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setTab('income');
    if (initialYearRecord) {
      const raw = extractRawThreeStatement(initialYearRecord);
      const stringify = (obj) =>
        Object.fromEntries(
          Object.entries(obj).map(([k, v]) => [k, v === null || v === undefined ? '' : String(v)])
        );
      setForm({
        year: initialYearRecord.year || '',
        income: stringify(raw.income),
        balance: stringify(raw.balance),
        cashFlow: stringify(raw.cashFlow),
      });
    } else {
      setForm(createEmptyThreeStatementForm('FY 2026–27'));
    }
    setErrors({ income: {}, balance: {}, cashFlow: {} });
    setDirty(false);
    setConfirmDiscard(false);
    setIsSubmitting(false);
    setSubmitError(null);
    lockRef.current = false;
  }, [open, initialYearRecord]);

  const requestClose = () => {
    if (isSubmitting) return;
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setDirty(false);
    onClose?.();
  };

  const updateField = (section, key, val) => {
    setDirty(true);
    setConfirmDiscard(false);
    if (submitError) setSubmitError(null);
    setForm((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: val },
    }));
    if (errors[section]?.[key]) {
      setErrors((prev) => ({
        ...prev,
        [section]: { ...prev[section], [key]: undefined },
      }));
    }
  };

  // Real-time live preview model
  const preview = useMemo(
    () =>
      buildThreeStatementModel({
        year: form.year || 'Draft',
        threeStatements: {
          source: 'three-statement',
          income: form.income,
          balance: form.balance,
          cashFlow: form.cashFlow,
        },
      }),
    [form]
  );

  const syncFromIncomeStatement = () => {
    const pbt = preview.income.lines.pbt;
    const da = preview.income.lines.depreciation;
    setForm((prev) => ({
      ...prev,
      cashFlow: {
        ...prev.cashFlow,
        profitBeforeTax: pbt !== null ? String(pbt) : prev.cashFlow.profitBeforeTax,
        depreciation: da !== null ? String(da) : prev.cashFlow.depreciation,
        openingCash:
          priorClosingCash !== null && prev.cashFlow.openingCash === ''
            ? String(priorClosingCash)
            : prev.cashFlow.openingCash,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockRef.current || isSubmitting) return;
    const res = validateThreeStatementEditor(
      form,
      existingYears,
      initialYearRecord?.year || null
    );
    if (!res.isValid) {
      setErrors(res.errors);
      if (Object.keys(res.errors.income).length > 0) setTab('income');
      else if (Object.keys(res.errors.balance).length > 0) setTab('balance');
      else if (Object.keys(res.errors.cashFlow).length > 0) setTab('cashFlow');
      return;
    }

    lockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSave?.(form, initialYearRecord?.year || null);
      setDirty(false);
      setConfirmDiscard(false);
      onClose?.();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to save financial statements. Your edits are preserved.');
    } finally {
      lockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const renderFieldInput = (section, def) => {
    const err = errors[section]?.[def.key];
    return (
      <div key={def.key}>
        <label className="block text-[11.5px] font-bold text-espresso-700 mb-1">
          {def.label} <span className="text-terracotta">*</span>
        </label>
        <input
          type="number"
          step="any"
          value={form[section][def.key] ?? ''}
          onChange={(e) => updateField(section, def.key, e.target.value)}
          placeholder="Enter ₹ Cr (0 if zero)"
          className={`w-full rounded-xl border bg-ivory-50 px-3 py-2 text-sm tabular-nums text-espresso placeholder:text-taupe-light focus:outline-none focus:ring-2 transition-all ${
            err
              ? 'border-terracotta focus:border-terracotta focus:ring-terracotta-border/60'
              : 'border-sand focus:border-copper-400 focus:ring-copper-200/60'
          }`}
        />
        {err ? (
          <p className="mt-1 text-[11px] font-semibold text-terracotta">{err}</p>
        ) : (
          <p className="mt-1 text-[10.5px] text-taupe leading-snug">{def.hint}</p>
        )}
      </div>
    );
  };

  const balOk = preview.balance.isBalanced;
  const cfOk = preview.cashFlow.isCashReconciled;

  return (
    <Modal
      open={open}
      onClose={requestClose}
      title={
        isEditing
          ? `Edit Three Financial Statements — ${initialYearRecord.year}`
          : 'New Three-Statement Financial Year'
      }
      subtitle={`${companyName} · All figures in ₹ Crores. Blank fields stay explicitly Missing until entered (not assumed zero).`}
      icon={FileSpreadsheet}
      maxWidth="max-w-4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Top Row: Year Label + Live Cross-Statement Health Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-taupe mb-1">
              Financial Year Label <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={form.year}
              onChange={(e) => {
                setForm((p) => ({ ...p, year: e.target.value }));
                if (errors._year) setErrors((p) => ({ ...p, _year: undefined }));
              }}
              placeholder="e.g., FY 2026–27"
              className="w-full rounded-xl border border-sand bg-ivory-50 px-3.5 py-2 text-sm font-semibold text-espresso focus:border-copper-400 focus:outline-none focus:ring-2 focus:ring-copper-200/60"
            />
            {errors._year && (
              <p className="mt-1 text-[11px] font-semibold text-terracotta">{errors._year}</p>
            )}
          </div>

          <div className="md:col-span-8 grid grid-cols-3 gap-2.5 rounded-2xl bg-copper-50/75 border border-copper-200/80 p-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">Live PAT</p>
              <p className="text-sm font-extrabold text-espresso tabular-nums">
                {preview.income.lines.pat !== null ? `₹${formatCr(preview.income.lines.pat)}` : 'Missing'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">Balance Check</p>
              <p
                className={`text-xs font-bold mt-0.5 inline-flex items-center gap-1 ${
                  balOk === true ? 'text-sage' : balOk === false ? 'text-terracotta' : 'text-ochre'
                }`}
              >
                {balOk === true ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Balanced
                  </>
                ) : balOk === false ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> Diff ₹{formatCr(Math.abs(preview.balance.balanceDiff))}
                  </>
                ) : (
                  'Incomplete'
                )}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-copper-700">Cash Check</p>
              <p
                className={`text-xs font-bold mt-0.5 inline-flex items-center gap-1 ${
                  cfOk === true ? 'text-sage' : cfOk === false ? 'text-terracotta' : 'text-ochre'
                }`}
              >
                {cfOk === true ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Matched
                  </>
                ) : cfOk === false ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> Diff ₹{formatCr(Math.abs(preview.cashFlow.cashDiff))}
                  </>
                ) : (
                  'Incomplete'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Statement Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-ivory-200 p-1 border border-sand">
            {EDITOR_TABS.map((t) => {
              const active = tab === t.id;
              const secErrs = Object.keys(errors[t.id] || {}).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    active ? 'text-copper-800' : 'text-taupe hover:text-espresso'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="threeStmtEditorTab"
                      transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-ivory-50 shadow-soft border border-copper-200/70"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                  {secErrs > 0 && (
                    <span className="relative z-10 rounded-full bg-terracotta text-ivory-50 px-1.5 py-0.2 text-[9.5px] font-bold">
                      {secErrs}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab === 'cashFlow' && (
            <button
              type="button"
              onClick={syncFromIncomeStatement}
              className="inline-flex items-center gap-1.5 rounded-xl bg-copper-50 border border-copper-200 px-3 py-1.5 text-xs font-bold text-copper-700 hover:bg-copper-100/70 transition-colors"
            >
              <Link2 className="h-3.5 w-3.5" />
              Pull PBT, D&amp;A{priorClosingCash !== null ? ' & Opening Cash' : ''}
            </button>
          )}
        </div>

        {/* Active Tab Fields */}
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: LUXE_EASE }}
          className="space-y-5"
        >
          {tab === 'income' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {THREE_STATEMENT_FIELD_DEFS.income.map((def) => renderFieldInput('income', def))}
            </div>
          )}

          {tab === 'balance' && (
            <div className="space-y-5">
              {[
                { key: 'currentAssets', label: 'Current Assets' },
                { key: 'nonCurrentAssets', label: 'Non-Current Assets' },
                { key: 'currentLiabilities', label: 'Current Liabilities' },
                { key: 'nonCurrentLiabilities', label: 'Non-Current Liabilities' },
                { key: 'equity', label: "Shareholders' Equity" },
              ].map((grp) => (
                <div key={grp.key} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-copper-500" />
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-espresso-700">
                      {grp.label}
                    </h4>
                    <div className="flex-1 h-px bg-ivory-300" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {THREE_STATEMENT_FIELD_DEFS.balance[grp.key].map((def) =>
                      renderFieldInput('balance', def)
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'cashFlow' && (
            <div className="space-y-5">
              {[
                { key: 'operating', label: 'Operating Activities (Indirect Method)' },
                { key: 'investing', label: 'Investing Activities' },
                { key: 'financing', label: 'Financing Activities' },
                { key: 'bridge', label: 'Cash Reconciliation Bridge' },
              ].map((grp) => (
                <div key={grp.key} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-copper-500" />
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-espresso-700">
                      {grp.label}
                    </h4>
                    <div className="flex-1 h-px bg-ivory-300" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {THREE_STATEMENT_FIELD_DEFS.cashFlow[grp.key].map((def) =>
                      renderFieldInput('cashFlow', def)
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Cross-statement warning strip inside editor */}
        {(balOk === false || cfOk === false) && (
          <div className="rounded-xl bg-ochre-soft border border-ochre-border px-4 py-2.5 text-xs font-semibold text-ochre flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              You can still save draft figures, though{' '}
              {balOk === false && 'the Balance Sheet does not balance'}
              {balOk === false && cfOk === false && ' and '}
              {cfOk === false && 'Closing Cash does not match Balance Sheet Cash'}. Reconciliation warnings will display clearly on the statements page.
            </span>
          </div>
        )}

        {submitError && (
          <div className="rounded-xl bg-terracotta-soft border border-terracotta-border px-4 py-2.5 text-xs font-semibold text-terracotta flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {confirmDiscard && (
          <div className="rounded-xl bg-ochre-soft border border-ochre-border px-4 py-2.5 text-xs font-semibold text-ochre flex flex-wrap items-center justify-between gap-2">
            <span>You have unsaved statement edits. Discard changes and close?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-lg border border-sand bg-ivory-50 px-2.5 py-1 text-[11px] font-bold text-espresso"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirty(false);
                  setConfirmDiscard(false);
                  onClose?.();
                }}
                className="rounded-lg bg-terracotta px-2.5 py-1 text-[11px] font-bold text-ivory-50"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={requestClose} disabled={isSubmitting}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                {persistenceMode === 'authenticated' ? 'Saving to PostgreSQL...' : 'Saving...'}
              </>
            ) : isEditing ? (
              'Save 3-Statement Updates'
            ) : (
              'Save Financial Statements'
            )}
          </ActionButton>
        </div>
      </form>
    </Modal>
  );
}
