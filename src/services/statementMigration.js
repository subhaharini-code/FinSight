// Safe, Explicit Legacy localStorage -> PostgreSQL Three-Statement Migration Engine (Phase 8C.5)
//
// Guarantees:
// - Imports ONLY into already-existing PostgreSQL (company, financial_year) pairs.
// - Never overwrites an existing PostgreSQL statement (skips safely).
// - Never fabricates missing statements — migrates only statements actually present locally.
// - Tracks per-user progress (`finsight_stmt_migration_v1_<userId>`) after each write.
// - Never modifies or deletes original localStorage records.

import { normalizeBackendFiscalYear } from './financialYearMapper.js';
import {
  toBackendBalancePayload,
  toBackendCashFlowPayload,
  toBackendIncomePayload,
} from './statementMapper.js';

export const STMT_MIGRATION_STORAGE_PREFIX = 'finsight_stmt_migration_v1_';

function defaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Restricted storage access
  }
  return null;
}

function keyForUser(userId) {
  return `${STMT_MIGRATION_STORAGE_PREFIX}${String(userId)}`;
}

function emptyProgress(userId) {
  return {
    userId,
    mapping: {}, // { [`${companyId}:${fyId}:${section}`]: true }
    migrated: [],
    failed: [],
    lastRunAt: null,
  };
}

export function loadStmtMigrationProgress(userId, storage = defaultStorage()) {
  if (userId === null || userId === undefined || !storage) return emptyProgress(userId ?? null);
  try {
    const raw = storage.getItem(keyForUser(userId));
    if (!raw) return emptyProgress(userId);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyProgress(userId);
    return {
      userId,
      mapping: parsed.mapping && typeof parsed.mapping === 'object' ? { ...parsed.mapping } : {},
      migrated: Array.isArray(parsed.migrated) ? [...parsed.migrated] : [],
      failed: Array.isArray(parsed.failed) ? [...parsed.failed] : [],
      lastRunAt: parsed.lastRunAt || null,
    };
  } catch {
    return emptyProgress(userId);
  }
}

export function saveStmtMigrationProgress(userId, progress, storage = defaultStorage()) {
  if (userId === null || userId === undefined || !storage) return;
  try {
    storage.setItem(keyForUser(userId), JSON.stringify(progress));
  } catch {
    // Best effort
  }
}

function safeNormFy(label) {
  try {
    return normalizeBackendFiscalYear(label);
  } catch {
    return null;
  }
}

/**
 * Builds an explicit migration plan matching legacy three-statement records against
 * EXISTING backend financial years for one authenticated company.
 */
export function buildStmtMigrationPlan({
  backendCompanyId,
  backendFinancialYears = [],
  legacyCompany = null,
  existingStatementsByFy = {},
  progress = emptyProgress(null),
}) {
  if (!legacyCompany || !Array.isArray(backendFinancialYears) || backendFinancialYears.length === 0) {
    return { items: [], totalCount: 0, pendingCount: 0, migratedCount: 0, existingCount: 0 };
  }

  const backendByFy = new Map();
  backendFinancialYears.forEach((fy) => {
    const norm = safeNormFy(fy.fiscalYear || fy.year);
    if (norm) backendByFy.set(norm, fy);
  });

  const failedByKey = new Map();
  (progress?.failed || []).forEach((f) => failedByKey.set(String(f.mapKey), f));

  const items = [];

  (legacyCompany.financialYears || []).forEach((legacyFy) => {
    const ts = legacyFy?.threeStatements;
    if (!ts) return; // Never fabricate missing statements from summary rows

    const norm = safeNormFy(legacyFy.year);
    const targetFy = norm ? backendByFy.get(norm) : null;
    if (!targetFy) return; // Safe matching requires an existing backend FY record

    const fyId = targetFy.backendId ?? targetFy.id;
    const existing = existingStatementsByFy[String(fyId)] || {};

    [
      { section: 'income', label: 'Income Statement', data: ts.income, exists: Boolean(existing.incomeDto) },
      { section: 'balance', label: 'Balance Sheet', data: ts.balance, exists: Boolean(existing.balanceDto) },
      { section: 'cashFlow', label: 'Cash Flow Statement', data: ts.cashFlow, exists: Boolean(existing.cashFlowDto) },
    ].forEach((entry) => {
      if (!entry.data) return;
      const mapKey = `${backendCompanyId}:${fyId}:${entry.section}`;

      if (progress?.mapping?.[mapKey]) {
        items.push({
          mapKey,
          backendCompanyId,
          fyId,
          fiscalYear: norm,
          section: entry.section,
          label: entry.label,
          data: entry.data,
          status: 'migrated',
          reason: 'Already imported to PostgreSQL.',
          selectable: false,
        });
      } else if (entry.exists) {
        items.push({
          mapKey,
          backendCompanyId,
          fyId,
          fiscalYear: norm,
          section: entry.section,
          label: entry.label,
          data: entry.data,
          status: 'exists_on_backend',
          reason: 'Statement already exists on server (will not overwrite).',
          selectable: false,
        });
      } else if (failedByKey.has(mapKey)) {
        items.push({
          mapKey,
          backendCompanyId,
          fyId,
          fiscalYear: norm,
          section: entry.section,
          label: entry.label,
          data: entry.data,
          status: 'failed',
          reason: failedByKey.get(mapKey).error || 'Previous attempt failed.',
          selectable: true,
        });
      } else {
        items.push({
          mapKey,
          backendCompanyId,
          fyId,
          fiscalYear: norm,
          section: entry.section,
          label: entry.label,
          data: entry.data,
          status: 'pending',
          reason: 'Ready to copy to PostgreSQL.',
          selectable: true,
        });
      }
    });
  });

  return {
    items,
    totalCount: items.length,
    pendingCount: items.filter((i) => i.selectable).length,
    migratedCount: items.filter((i) => i.status === 'migrated').length,
    existingCount: items.filter((i) => i.status === 'exists_on_backend').length,
  };
}

/**
 * Explicitly migrates selected statements one by one with per-item progress saving.
 * Never overwrites existing PostgreSQL statements; never mutates localStorage source data.
 */
export async function migrateLegacyStatements({
  userId,
  selectedMapKeys = [],
  planItems = [],
  statementApi,
  storage = defaultStorage(),
}) {
  if (userId === null || userId === undefined) {
    throw new Error('An authenticated user is required to migrate statements.');
  }
  const selectedSet = new Set(selectedMapKeys.map(String));
  const progress = loadStmtMigrationProgress(userId, storage);
  const nextFailed = [...(progress.failed || [])].filter((f) => !selectedSet.has(String(f.mapKey)));

  const migrated = [];
  const skipped = [];
  const failed = [];
  const updatedByFy = {}; // { [fyId]: { incomeDto?, balanceDto?, cashFlowDto? } }

  const targets = planItems.filter((item) => selectedSet.has(String(item.mapKey)));

  for (const item of targets) {
    if (progress.mapping[item.mapKey] || item.status === 'exists_on_backend') {
      skipped.push({ mapKey: item.mapKey, fiscalYear: item.fiscalYear, section: item.section });
      continue;
    }

    try {
      let dto;
      if (item.section === 'income') {
        dto = await statementApi.upsertIncomeStatement(
          item.backendCompanyId,
          item.fyId,
          toBackendIncomePayload(item.data)
        );
        updatedByFy[String(item.fyId)] = { ...(updatedByFy[String(item.fyId)] || {}), incomeDto: dto };
      } else if (item.section === 'balance') {
        dto = await statementApi.upsertBalanceSheet(
          item.backendCompanyId,
          item.fyId,
          toBackendBalancePayload(item.data)
        );
        updatedByFy[String(item.fyId)] = { ...(updatedByFy[String(item.fyId)] || {}), balanceDto: dto };
      } else {
        dto = await statementApi.upsertCashFlowStatement(
          item.backendCompanyId,
          item.fyId,
          toBackendCashFlowPayload(item.data)
        );
        updatedByFy[String(item.fyId)] = { ...(updatedByFy[String(item.fyId)] || {}), cashFlowDto: dto };
      }

      progress.mapping[item.mapKey] = true;
      progress.migrated.push({
        mapKey: item.mapKey,
        fiscalYear: item.fiscalYear,
        section: item.section,
        migratedAt: new Date().toISOString(),
      });
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveStmtMigrationProgress(userId, progress, storage);
      migrated.push({ mapKey: item.mapKey, fiscalYear: item.fiscalYear, section: item.section });
    } catch (err) {
      const failEntry = {
        mapKey: item.mapKey,
        fiscalYear: item.fiscalYear,
        section: item.section,
        error: err?.message || 'Failed to import statement.',
        failedAt: new Date().toISOString(),
      };
      failed.push(failEntry);
      nextFailed.push(failEntry);
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveStmtMigrationProgress(userId, progress, storage);
    }
  }

  progress.failed = nextFailed;
  progress.lastRunAt = new Date().toISOString();
  saveStmtMigrationProgress(userId, progress, storage);

  return { migrated, skipped, failed, updatedByFy, progress };
}
