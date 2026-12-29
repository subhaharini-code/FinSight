// Explicit Legacy localStorage -> PostgreSQL Three-Statement Migration Modal (Phase 8C.5)
// Only imports into already-existing PostgreSQL financial years. Never overwrites existing server statements.

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  SkipForward,
} from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';

const BADGES = {
  pending: { label: 'Ready', className: 'bg-copper-50 text-copper-800 border-copper-200' },
  migrated: { label: 'Imported', className: 'bg-sage-soft text-sage border-sage-border' },
  exists_on_backend: { label: 'On Server', className: 'bg-ivory-200 text-espresso-700 border-sand' },
  failed: { label: 'Failed — Retryable', className: 'bg-terracotta-soft text-terracotta border-terracotta-border' },
};

export function LegacyStmtMigrationModal({
  open,
  onClose,
  companyName,
  plan,
  isMigrating = false,
  lastResult = null,
  onConfirmMigrate,
}) {
  const selectableKeys = useMemo(
    () => (plan?.items || []).filter((item) => item.selectable).map((item) => item.mapKey),
    [plan]
  );
  const [selectedKeys, setSelectedKeys] = useState(selectableKeys);

  useEffect(() => {
    if (open) setSelectedKeys(selectableKeys);
  }, [open, selectableKeys.join('|')]);

  const toggle = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <Modal
      open={open}
      onClose={isMigrating ? undefined : onClose}
      title={`Import Statements — ${companyName || 'Company'}`}
      subtitle="Copy matching offline three-statement records into existing PostgreSQL financial years."
      icon={FileSpreadsheet}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-copper-200/80 bg-copper-50/70 p-3.5 flex items-start gap-2.5 text-xs text-espresso-700">
          <ShieldCheck className="h-4 w-4 text-copper-700 shrink-0 mt-0.5" />
          <p>
            Only imports into <strong>already-existing PostgreSQL financial years</strong>.
            Existing server statements are skipped (never overwritten), missing statements are never fabricated,
            and original <strong>localStorage</strong> data remains untouched.
          </p>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-2xl border border-sand bg-ivory-50 divide-y divide-ivory-300/70">
          {(plan?.items || []).map((item) => {
            const badge = BADGES[item.status] || BADGES.pending;
            const checked = selectedKeys.includes(item.mapKey);
            return (
              <label
                key={item.mapKey}
                className={`flex items-start gap-3 p-3.5 ${
                  item.selectable ? 'cursor-pointer hover:bg-ivory-100' : 'opacity-80 cursor-default'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.selectable ? checked : false}
                  disabled={!item.selectable || isMigrating}
                  onChange={() => toggle(item.mapKey)}
                  className="mt-1 h-4 w-4 rounded border-sand text-copper-600 focus:ring-copper-400"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-espresso">
                      {item.fiscalYear} · {item.label}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className={`text-[11px] ${item.status === 'failed' ? 'text-terracotta font-semibold' : 'text-taupe'}`}>
                    {item.reason}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        {lastResult && (
          <div className="rounded-2xl border border-sand bg-ivory-100 p-3 text-xs flex flex-wrap items-center gap-3 font-bold text-espresso">
            <span className="inline-flex items-center gap-1 text-sage">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {lastResult.migrated.length} imported
            </span>
            {lastResult.skipped.length > 0 && (
              <span className="inline-flex items-center gap-1 text-espresso-700">
                <SkipForward className="h-3.5 w-3.5" />
                {lastResult.skipped.length} skipped
              </span>
            )}
            {lastResult.failed.length > 0 && (
              <span className="inline-flex items-center gap-1 text-terracotta">
                <AlertTriangle className="h-3.5 w-3.5" />
                {lastResult.failed.length} failed
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose} disabled={isMigrating}>
            Close
          </ActionButton>
          <ActionButton
            onClick={() => onConfirmMigrate?.(selectedKeys)}
            disabled={selectedKeys.length === 0 || isMigrating}
          >
            {isMigrating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Database className="h-4 w-4" />
                Import {selectedKeys.length} Selected
              </>
            )}
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
}
