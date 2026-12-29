// Safe, Explicit Legacy localStorage -> PostgreSQL Saved Scenario Migration Engine (Phase 8C.6)
//
// Guarantees:
// - Never deletes, modifies, or overwrites original `finsight_phase6_scenarios_v1`.
// - Never overwrites existing PostgreSQL scenarios.
// - Matches scenarios strictly to the mapped legacy company for the active authenticated user.
// - Tracks per-user progress (`finsight_scenario_migration_v1_<userId>`) after each write.
// - Supports partial failure and duplicate-free retry.

import { normalizeBackendFiscalYear } from './financialYearMapper.js';
import {
  fromBackendScenarioDto,
  toBackendScenarioCreatePayload,
} from './scenarioMapper.js';

export const SCENARIO_MIGRATION_STORAGE_PREFIX = 'finsight_scenario_migration_v1_';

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
  return `${SCENARIO_MIGRATION_STORAGE_PREFIX}${String(userId)}`;
}

function emptyProgress(userId) {
  return {
    userId,
    mapping: {}, // { [`${backendCompanyId}:${legacyScenarioId}`]: backendScenarioId }
    migrated: [],
    failed: [],
    lastRunAt: null,
  };
}

export function loadScenarioMigrationProgress(userId, storage = defaultStorage()) {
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

export function saveScenarioMigrationProgress(userId, progress, storage = defaultStorage()) {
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

function signature(name, fyLabel) {
  return `${String(name || '').trim().toLowerCase()}|${safeNormFy(fyLabel) || String(fyLabel || '').trim().toLowerCase()}`;
}

/**
 * Builds an explicit migration plan for legacy scenarios belonging to ONE mapped company.
 */
export function buildScenarioMigrationPlan({
  backendCompanyId,
  legacyCompanyId,
  legacyScenarios = [],
  backendScenarios = [],
  progress = emptyProgress(null),
}) {
  if (!backendCompanyId || !legacyCompanyId) {
    return { items: [], totalCount: 0, pendingCount: 0, migratedCount: 0, existingCount: 0 };
  }

  const existingBySig = new Map();
  backendScenarios.forEach((scn) => {
    existingBySig.set(signature(scn.name, scn.baseFiscalYear || scn.year), scn);
  });

  const failedByKey = new Map();
  (progress?.failed || []).forEach((f) => failedByKey.set(String(f.mapKey), f));

  const companyLegacy = legacyScenarios.filter(
    (s) => String(s.companyId) === String(legacyCompanyId)
  );

  const items = companyLegacy.map((legacy) => {
    const mapKey = `${backendCompanyId}:${String(legacy.id)}`;
    const sig = signature(legacy.name, legacy.year);
    const existing = existingBySig.get(sig);

    if (progress?.mapping?.[mapKey] !== undefined) {
      return {
        mapKey,
        backendCompanyId,
        legacy,
        status: 'migrated',
        backendId: progress.mapping[mapKey],
        reason: 'Already imported to your account.',
        selectable: false,
      };
    }

    if (existing) {
      return {
        mapKey,
        backendCompanyId,
        legacy,
        status: 'exists_on_backend',
        backendId: existing.backendId ?? existing.id,
        reason: 'Matching scenario already exists on server (will not overwrite).',
        selectable: false,
      };
    }

    if (failedByKey.has(mapKey)) {
      return {
        mapKey,
        backendCompanyId,
        legacy,
        status: 'failed',
        backendId: null,
        reason: failedByKey.get(mapKey).error || 'Previous attempt failed.',
        selectable: true,
      };
    }

    return {
      mapKey,
      backendCompanyId,
      legacy,
      status: 'pending',
      backendId: null,
      reason: 'Ready to copy assumptions to PostgreSQL.',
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
 * Migrates selected legacy scenarios one by one with immediate per-item progress persistence.
 * Never overwrites existing PostgreSQL scenarios or modifies original localStorage data.
 */
export async function migrateLegacyScenarios({
  userId,
  selectedMapKeys = [],
  planItems = [],
  backendScenarios = [],
  scenarioApi,
  storage = defaultStorage(),
}) {
  if (userId === null || userId === undefined) {
    throw new Error('An authenticated user is required to migrate scenarios.');
  }
  const selectedSet = new Set(selectedMapKeys.map(String));
  const progress = loadScenarioMigrationProgress(userId, storage);

  const existingSigs = new Set(
    backendScenarios.map((s) => signature(s.name, s.baseFiscalYear || s.year))
  );
  const nextFailed = [...(progress.failed || [])].filter((f) => !selectedSet.has(String(f.mapKey)));

  const migrated = [];
  const skipped = [];
  const failed = [];
  const createdModels = [];

  const targets = planItems.filter((item) => selectedSet.has(String(item.mapKey)));

  for (const item of targets) {
    const sig = signature(item.legacy.name, item.legacy.year);

    if (progress.mapping[item.mapKey] !== undefined) {
      skipped.push({ mapKey: item.mapKey, name: item.legacy.name, reason: 'already_migrated' });
      continue;
    }

    if (existingSigs.has(sig)) {
      skipped.push({ mapKey: item.mapKey, name: item.legacy.name, reason: 'already_exists_on_backend' });
      continue;
    }

    try {
      const payload = toBackendScenarioCreatePayload({
        name: item.legacy.name,
        year: item.legacy.year,
        inputs: item.legacy.inputs || {},
      });
      const dto = await scenarioApi.createScenario(item.backendCompanyId, payload);
      const model = fromBackendScenarioDto(dto);

      progress.mapping[item.mapKey] = dto.id;
      progress.migrated.push({
        mapKey: item.mapKey,
        backendCompanyId: item.backendCompanyId,
        backendId: dto.id,
        name: item.legacy.name,
        migratedAt: new Date().toISOString(),
      });
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveScenarioMigrationProgress(userId, progress, storage);

      existingSigs.add(sig);
      createdModels.push(model);
      migrated.push({ mapKey: item.mapKey, backendId: dto.id, name: item.legacy.name });
    } catch (err) {
      const failEntry = {
        mapKey: item.mapKey,
        name: item.legacy.name,
        error: err?.message || 'Failed to import scenario.',
        failedAt: new Date().toISOString(),
      };
      failed.push(failEntry);
      nextFailed.push(failEntry);
      progress.failed = nextFailed;
      progress.lastRunAt = new Date().toISOString();
      saveScenarioMigrationProgress(userId, progress, storage);
    }
  }

  progress.failed = nextFailed;
  progress.lastRunAt = new Date().toISOString();
  saveScenarioMigrationProgress(userId, progress, storage);

  return { migrated, skipped, failed, createdModels, progress };
}
