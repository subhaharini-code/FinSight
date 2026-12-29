// Safe, Explicit Legacy LocalStorage -> PostgreSQL Company Migration Engine (Phase 8C.2)
//
// Guarantees:
// - NEVER modifies, deletes, or overwrites original `finsight_phase2_companies_v1` data.
// - NEVER silently uploads local companies without explicit user confirmation.
// - Tracks per-user progress & legacyId -> backendId mapping in isolated storage.
// - Prevents duplicates across retries via BOTH saved mapping AND backend name matching.
// - Handles partial failures gracefully so only failed/pending records are retried.

import { fromBackendCompanyDto, toBackendCompanyPayload } from './companyMapper.js';

export const MIGRATION_STORAGE_PREFIX = 'finsight_company_migration_v1_';

function defaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

function migrationKey(userId) {
  return `${MIGRATION_STORAGE_PREFIX}${String(userId)}`;
}

function emptyProgress(userId) {
  return {
    userId,
    mapping: {}, // { [legacyId]: backendId }
    migrated: [], // [{ legacyId, backendId, name, status, migratedAt }]
    failed: [], // [{ legacyId, name, error, failedAt }]
    lastRunAt: null,
  };
}

export function loadMigrationProgress(userId, storage = defaultStorage()) {
  if (userId === null || userId === undefined) return emptyProgress(null);
  if (!storage) return emptyProgress(userId);
  try {
    const raw = storage.getItem(migrationKey(userId));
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

export function saveMigrationProgress(userId, progress, storage = defaultStorage()) {
  if (userId === null || userId === undefined || !storage) return;
  try {
    storage.setItem(migrationKey(userId), JSON.stringify(progress));
  } catch {
    // Best-effort persistence
  }
}

function normName(name) {
  return String(name || '').trim().toLowerCase();
}

/**
 * Classifies legacy localStorage companies against migration history and current backend companies.
 * Never mutates either source.
 */
export function buildMigrationPlan({
  legacyCompanies = [],
  backendCompanies = [],
  progress = emptyProgress(null),
}) {
  const backendByName = new Map();
  backendCompanies.forEach((bc) => {
    const key = normName(bc?.name);
    if (key) backendByName.set(key, bc);
  });

  const failedById = new Map();
  (progress?.failed || []).forEach((f) => {
    failedById.set(String(f.legacyId), f);
  });

  const items = legacyCompanies.map((legacy) => {
    const legacyId = String(legacy.id);
    const mappedBackendId = progress?.mapping?.[legacyId] ?? null;
    const existingBackend = backendByName.get(normName(legacy.name)) || null;
    const lastFailure = failedById.get(legacyId) || null;

    if (mappedBackendId !== null && mappedBackendId !== undefined) {
      return {
        legacy,
        legacyId,
        status: 'migrated',
        backendId: mappedBackendId,
        reason: 'Already migrated to your account.',
        selectable: false,
      };
    }

    if (existingBackend) {
      return {
        legacy,
        legacyId,
        status: 'exists_on_backend',
        backendId: existingBackend.backendId ?? existingBackend.id,
        reason: 'A company with this name already exists on the server (will not overwrite).',
        selectable: false,
      };
    }

    if (lastFailure) {
      return {
        legacy,
        legacyId,
        status: 'failed',
        backendId: null,
        reason: lastFailure.error || 'Previous attempt failed.',
        selectable: true,
      };
    }

    return {
      legacy,
      legacyId,
      status: 'pending',
      backendId: null,
      reason: 'Ready to migrate.',
      selectable: true,
    };
  });

  const pendingCount = items.filter((i) => i.selectable).length;
  return {
    items,
    totalCount: items.length,
    pendingCount,
    migratedCount: items.filter((i) => i.status === 'migrated').length,
    existingCount: items.filter((i) => i.status === 'exists_on_backend').length,
  };
}

/**
 * Explicitly migrates user-selected legacy companies one at a time.
 * Persists progress after EACH item so retries never duplicate already-migrated companies.
 */
export async function migrateLegacyCompanies({
  userId,
  selectedLegacyIds,
  legacyCompanies = [],
  backendCompanies = [],
  companyApi,
  storage = defaultStorage(),
  onProgress = null,
}) {
  if (userId === null || userId === undefined) {
    throw new Error('An authenticated user is required to migrate companies.');
  }
  if (!companyApi || typeof companyApi.createCompany !== 'function') {
    throw new Error('companyApi.createCompany is required for migration.');
  }

  const selectedSet = new Set((selectedLegacyIds || []).map(String));
  const progress = loadMigrationProgress(userId, storage);

  const backendByName = new Map();
  const createdModels = [];
  backendCompanies.forEach((bc) => {
    const key = normName(bc?.name);
    if (key) backendByName.set(key, bc);
  });

  const migrated = [];
  const skipped = [];
  const failed = [];
  const nextFailedList = [...(progress.failed || [])].filter((f) => !selectedSet.has(String(f.legacyId)));

  const targets = legacyCompanies.filter((c) => selectedSet.has(String(c.id)));

  for (let i = 0; i < targets.length; i += 1) {
    const legacy = targets[i];
    const legacyId = String(legacy.id);
    const nameKey = normName(legacy.name);

    // Layer 1 duplicate guard: already in saved legacyId -> backendId mapping
    if (progress.mapping[legacyId] !== undefined) {
      skipped.push({
        legacyId,
        backendId: progress.mapping[legacyId],
        name: legacy.name,
        reason: 'already_migrated',
      });
      continue;
    }

    // Layer 2 duplicate guard: company name already exists on backend (never overwrite!)
    const existing = backendByName.get(nameKey);
    if (existing) {
      const existingId = existing.backendId ?? existing.id;
      progress.mapping[legacyId] = existingId;
      saveMigrationProgress(userId, progress, storage);
      skipped.push({
        legacyId,
        backendId: existingId,
        name: legacy.name,
        reason: 'already_exists_on_backend',
      });
      continue;
    }

    try {
      const payload = toBackendCompanyPayload(legacy);
      const dto = await companyApi.createCompany(payload);
      const mappedModel = fromBackendCompanyDto(dto);
      const backendId = dto.id;

      progress.mapping[legacyId] = backendId;
      progress.migrated.push({
        legacyId,
        backendId,
        name: legacy.name,
        status: 'migrated',
        migratedAt: new Date().toISOString(),
      });
      progress.failed = nextFailedList;
      progress.lastRunAt = new Date().toISOString();
      saveMigrationProgress(userId, progress, storage);

      backendByName.set(nameKey, mappedModel);
      createdModels.push(mappedModel);
      migrated.push({ legacyId, backendId, name: legacy.name });

      onProgress?.({ current: i + 1, total: targets.length, name: legacy.name, outcome: 'migrated' });
    } catch (err) {
      // Layer 3 duplicate guard: backend returned 409 Conflict
      if (err && err.status === 409) {
        skipped.push({
          legacyId,
          backendId: null,
          name: legacy.name,
          reason: 'backend_conflict_duplicate',
        });
        onProgress?.({ current: i + 1, total: targets.length, name: legacy.name, outcome: 'skipped' });
        continue;
      }

      const failEntry = {
        legacyId,
        name: legacy.name,
        error: err?.message || 'Failed to migrate company.',
        failedAt: new Date().toISOString(),
      };
      failed.push(failEntry);
      nextFailedList.push(failEntry);
      progress.failed = nextFailedList;
      progress.lastRunAt = new Date().toISOString();
      saveMigrationProgress(userId, progress, storage);

      onProgress?.({ current: i + 1, total: targets.length, name: legacy.name, outcome: 'failed' });
    }
  }

  progress.failed = nextFailedList;
  progress.lastRunAt = new Date().toISOString();
  saveMigrationProgress(userId, progress, storage);

  return {
    migrated,
    skipped,
    failed,
    createdModels,
    progress,
  };
}
