// Explicit Legacy localStorage -> PostgreSQL Company Migration Modal (Phase 8C.2)
// Never migrates automatically and never deletes original localStorage companies.

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  SkipForward,
} from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';

const STATUS_BADGES = {
  pending: {
    label: 'Ready',
    className: 'bg-copper-50 text-copper-800 border-copper-200',
  },
  migrated: {
    label: 'Migrated',
    className: 'bg-sage-soft text-sage border-sage-border',
  },
  exists_on_backend: {
    label: 'Exists on Server',
    className: 'bg-ivory-200 text-espresso-700 border-sand',
  },
  failed: {
    label: 'Failed — Retryable',
    className: 'bg-terracotta-soft text-terracotta border-terracotta-border',
  },
};

export function LegacyMigrationModal({
  open,
  onClose,
  plan,
  isMigrating = false,
  lastResult = null,
  onConfirmMigrate,
}) {
  const selectableIds = useMemo(
    () => (plan?.items || []).filter((item) => item.selectable).map((item) => item.legacyId),
    [plan]
  );

  const [selectedIds, setSelectedIds] = useState(selectableIds);

  useEffect(() => {
    if (open) {
      setSelectedIds(selectableIds);
    }
  }, [open, selectableIds.join('|')]);

  const toggleId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === selectableIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableIds);
    }
  };

  const handleMigrate = async () => {
    if (selectedIds.length === 0 || isMigrating) return;
    await onConfirmMigrate?.(selectedIds);
  };

  return (
    <Modal
      open={open}
      onClose={isMigrating ? undefined : onClose}
      title="Migrate Local Companies to PostgreSQL"
      subtitle="Review and explicitly confirm which offline localStorage company profiles to copy into your authenticated account."
      icon={Database}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-copper-200/80 bg-copper-50/70 p-3.5 flex items-start gap-2.5 text-xs text-espresso-700">
          <ShieldCheck className="h-4 w-4 text-copper-700 shrink-0 mt-0.5" />
          <p>
            Your original <strong>localStorage</strong> records are <strong>never deleted or overwritten</strong>.
            Existing companies on the server with matching names are skipped automatically.
            Financial statements and saved scenarios remain in offline mode until later migration phases.
          </p>
        </div>

        {/* Summary counts */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-taupe">
            <span>{plan?.totalCount || 0} local record(s)</span>
            <span>·</span>
            <span className="text-copper-700">{plan?.pendingCount || 0} ready/retryable</span>
            <span>·</span>
            <span className="text-sage">{plan?.migratedCount || 0} migrated</span>
            {plan?.existingCount > 0 && (
              <>
                <span>·</span>
                <span>{plan.existingCount} already on server</span>
              </>
            )}
          </div>
          {selectableIds.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              disabled={isMigrating}
              className="font-bold text-copper-700 hover:text-copper-800 disabled:opacity-50"
            >
              {selectedIds.length === selectableIds.length ? 'Deselect All' : 'Select All'}
            </button>
          )}
        </div>

        {/* Company Review List */}
        <div className="max-h-72 overflow-y-auto rounded-2xl border border-sand bg-ivory-50 divide-y divide-ivory-300/70">
          {(plan?.items || []).map((item) => {
            const badge = STATUS_BADGES[item.status] || STATUS_BADGES.pending;
            const checked = selectedIds.includes(item.legacyId);
            return (
              <label
                key={item.legacyId}
                className={`flex items-start gap-3 p-3.5 transition-colors ${
                  item.selectable ? 'cursor-pointer hover:bg-ivory-100' : 'opacity-80 cursor-default'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.selectable ? checked : false}
                  disabled={!item.selectable || isMigrating}
                  onChange={() => toggleId(item.legacyId)}
                  className="mt-1 h-4 w-4 rounded border-sand text-copper-600 focus:ring-copper-400"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-espresso truncate">
                      {item.legacy.name}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-taupe">
                    {item.legacy.industry || item.legacy.sector || 'Unspecified Industry'}
                    {item.legacy.location ? ` · ${item.legacy.location}` : ''}
                  </p>
                  {item.reason && (
                    <p
                      className={`text-[11px] ${
                        item.status === 'failed' ? 'text-terracotta font-semibold' : 'text-taupe-light'
                      }`}
                    >
                      {item.reason}
                    </p>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {/* Last Migration Result Banner */}
        {lastResult && (
          <div className="rounded-2xl border border-sand bg-ivory-100 p-3.5 text-xs space-y-1">
            <div className="flex flex-wrap items-center gap-3 font-bold text-espresso">
              <span className="inline-flex items-center gap-1 text-sage">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {lastResult.migrated.length} migrated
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
            {lastResult.failed.length > 0 && (
              <p className="text-terracotta">
                Original localStorage data was preserved. Review the errors above and retry safely without duplicating migrated companies.
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose} disabled={isMigrating}>
            Close
          </ActionButton>
          <ActionButton
            onClick={handleMigrate}
            disabled={selectedIds.length === 0 || isMigrating}
          >
            {isMigrating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Migrating...
              </>
            ) : (
              <>
                <Database className="h-4 w-4" />
                Migrate {selectedIds.length} Selected {selectedIds.length === 1 ? 'Company' : 'Companies'}
              </>
            )}
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
}
