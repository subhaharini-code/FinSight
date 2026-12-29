// Safe, Explicit Legacy localStorage -> PostgreSQL Financial Year Metadata Migration (Phase 8C.4)
//
// Guarantees:
// - Metadata ONLY (fiscal_year + currency). Never fabricates or uploads financial statements.
// - Never deletes, modifies, or overwrites original localStorage data.
// - Isolated strictly per authenticated user (`finsight_fy_migration_v1_<userId>`).
// - 3-layer duplicate prevention: saved mapping + normalized fiscal year check + 409 guard.
// - Safe retry after partial failure.

import {
  fromBackendFinancialYearDto,
  normalizeBackendFiscalYear,
} from './financialYearMapper.js';

export const FY_MIGRATION_STORAGE_PREFIX = 'finsight_fy_migration_v1_';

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
  return `${FY_MIGRATION_STORAGE_PREFIX}${String(userId)}`;
}

function emptyProgress(userId) {
  return {
    userId,
    // { [`${backendCompanyId}:${normalizedFiscalYear}`]: backendFinancialYearId }
    mapping: {},
    migrated: [],
    failed: [],
    lastRunAt: null,
  };
}

export function loadFyMigrationProgress(userId, storage = defaultStorage()) {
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

export function saveFyMigrationProgress(userId, progress, storage = defaultStorage()) {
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
 * Finds the legacy localStorage company mapped to a backend company (via Phase 8C.2 mapping
 * OR exact case-insensitive name match) without mutating localStorage.
 */
export function findLegacyCompanyForBackend(backendCompany, legacyCompanies = [], companyMapping = {}) {
  if (!backendCompany || !Array.isArray(legacyCompanies) || legacyCompanies.length === 0) return null;
  const targetBackendId = backendCompany.backendId ?? backendCompany.id;

  // Prefer explicit Phase 8C.2 legacyId -> backendId mapping
  for (const [legacyId, mappedBackendId] of Object.entries(companyMapping || {})) {
    if (String(mappedBackendId) === String(targetBackendId)) {
      const match = legacyCompanies.find((lc) => String(lc.id) === String(legacyId));
      if (match) return match;
    }
  }

  // Fallback: exact normalized name match
  const targetName = String(backendCompany.name || '').trim().toLowerCase();
  if (!targetName) return null;
  return (
    legacyCompanies.find((lc) => String(lc.name || '').trim().toLowerCase() === targetName) || null
  );
}

/**
 * Builds an explicit migration plan for ONE backend company's legacy financial years.
 */
export function buildFyMigrationPlan({
  backendCompany,
  legacyCompany,
  backendYears = [],
  progress = emptyProgress(null),
}) {
  if (!backendCompany || !legacyCompany) {
    return { items: [], totalCount: 0, pendingCount: 0, migratedCount: 0, existingCount: 0 };
  }

  const backendCompanyId = backendCompany.backendId ?? backendCompany.id;
  const existingByFy = new Map();
  backendYears.forEach((fy) => {
    const norm = safeNormFy(fy.fiscalYear || fy.year);
    if (norm) existingByFy.set(norm, fy);
  });

  const failedByKey = new Map();
  (progress?.failed || []).forEach((f) => {
    failedByKey.set(String(f.mapKey), f);
  });

  const items = (legacyCompany.financialYears || []).map((legacyFy) => {
    const normalizedFy = safeNormFy(legacyFy.year);
    const mapKey = `${backendCompanyId}:${normalizedFy || legacyFy.year}`;

    if (!normalizedFy) {
      return {
        mapKey,
        legacyYear: legacyFy.year,
        fiscalYear: null,
        currency: 'INR_CR',
        status: 'invalid',
        backendId: null,
        reason: 'Invalid fiscal year label format — skipped.',
        selectable: false,
      };
    }

    if (progress?.mapping?.[mapKey] !== undefined) {
      return {
        mapKey,
        legacyYear: legacyFy.year,
        fiscalYear: normalizedFy,
        currency: 'INR_CR',
        status: 'migrated',
        backendId: progress.mapping[mapKey],
        reason: 'Already imported to this company.',
        selectable: false,
      };
    }

    const existing = existingByFy.get(normalizedFy);
    if (existing) {
      return {
        mapKey,
        legacyYear: legacyFy.year,
        fiscalYear: normalizedFy,
        currency: existing.currency || 'INR_CR',
        status: 'exists_on_backend',
        backendId: existing.backendId ?? existing.id,
        reason: 'Already exists on server (will not overwrite).',
        selectable: false,
      };
    }

    const lastFail = failedByKey.get(mapKey);
    if (lastFail) {
      return {
        mapKey,
        legacyYear: legacyFy.year,
        fiscalYear: normalizedFy,
        currency: 'INR_CR',
        status: 'failed',
        backendId: null,
        reason: lastFail.error || 'Previous attempt failed.',
        selectable: true,
      };
    }

    return {
      mapKey,
      legacyYear: legacyFy.year,
      fiscalYear: normalizedFy,
      currency: 'INR_CR',
      status: 'pending',
      backendId: null,
      reason: 'Metadata only (no statement numbers created).',
      selectable: true,
    };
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
 * Migrates selected legacy financial years (metadata ONLY: fiscal_year + currency) one at a time.
 * Never creates statements, never overwrites server rows, never mutates localStorage source data.
 */
export async function migrateLegacyFinancialYears({
  userId,
  backendCompanyId,
  selectedMapKeys = [],
  planItems = [],
  backendYears = [],
  financialYearApi,
  storage = defaultStorage(),
}) {
  if (userId === null || userId === undefined) {
    throw new Error('An authenticated user is required to migrate financial years.');
  }
  const selectedSet = new Set(selectedMapKeys.map(String));
  const progress = loadFyMigrationProgress(userId, storage);

  const existingSet = new Set(
    backendYears.map((fy) => safeNormFy(fy.fiscalYear || fy.year)).filter(Boolean)
  );
  const nextFailed = [...(progress.failed || [])].filter((f) => !selectedSet.has(String(f.mapKey)));

  const migrated = [];
  const skipped = [];
  const failed = [];
  const createdModels = [];

  const targets = planItems.filter((item) => selectedSet.has(String(item.mapKey)) && item.fiscalYear);

  for (const item of targets) {
    // Layer 1 duplicate guard
    if (progress.mapping[item.mapKey] !== undefined) {
      skipped.push({ mapKey: item.mapKey, fiscalYear: item.fiscalYear, reason: 'already_migrated' });
      continue;
    }

    // Layer 2 duplicate guard
    if (existingSet.has(item.fiscalYear)) {
      skipped.push({ mapKey: item.mapKey, fiscalYear: item.fiscalYear, reason: 'already_exists_on_backend' });
      continue;
    }

    try {
      const dto = await financialYearApi.createFinancialYear(backendCompanyId, {
        fiscal_year: item.fiscalYear,
        start_date: null,
        end_date: null,
        currency: item.currency || 'INR_CR',
      });
      const model = fromBackendFinancialYearDto(dto);
      progress.mapping[item.mapKey] = dto.id;
      progress.migrated.push({
        mapKey: item.mapKey,
        backendCompanyId,
        backendId: dto.id,
        fiscalYear: item.fiscalYear,
        migratedAt: new Date().toISOString(),
      });
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveFyMigrationProgress(userId, progress, storage);

      existingSet.add(item.fiscalYear);
      createdModels.push(model);
      migrated.push({ mapKey: item.mapKey, backendId: dto.id, fiscalYear: item.fiscalYear });
    } catch (err) {
      // Layer 3 duplicate guard: 409 Conflict
      if (err && err.status === 409) {
        skipped.push({ mapKey: item.mapKey, fiscalYear: item.fiscalYear, reason: 'backend_conflict_duplicate' });
        continue;
      }

      const failEntry = {
        mapKey: item.mapKey,
        fiscalYear: item.fiscalYear,
        error: err?.message || 'Failed to import financial year.',
        failedAt: new Date().toISOString(),
      };
      failed.push(failEntry);
      nextFailed.push(failEntry);
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveFyMigrationProgress(userId, progress, storage);
    }
  }

  progress.failed = nextFailed;
  progress.lastRunAt = new Date().toISOString();
  saveFyMigrationProgress(userId, progress, storage);

  return { migrated, skipped, failed, createdModels, progress };
}
