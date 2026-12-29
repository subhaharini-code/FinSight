// Separate localStorage repository for Phase 6 Custom Saved Scenarios.
// Kept strictly isolated from Phase 2–5 company data so original statements are never overwritten.

import { scenarioApi as defaultScenarioApi } from './scenarioApi.js';
import {
  fromBackendScenarioDto,
  toBackendScenarioCreatePayload,
  toBackendScenarioUpdatePayload,
} from './scenarioMapper.js';

export const SCENARIOS_STORAGE_KEY = 'finsight_phase6_scenarios_v1';
const SCENARIOS_KEY = SCENARIOS_STORAGE_KEY;

export function loadSavedScenarios() {
  try {
    const raw = localStorage.getItem(SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistScenarios(list) {
  try {
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(list));
  } catch {
    // Graceful no-op
  }
}

export function createSavedScenario({ companyId, year, name, inputs }) {
  const id = `scn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const record = {
    id,
    companyId,
    year,
    name: String(name || 'Custom Scenario').trim(),
    inputs: { ...inputs },
    updatedAt: new Date().toISOString(),
  };
  const next = [record, ...loadSavedScenarios()];
  persistScenarios(next);
  return { record, list: next };
}

export function renameSavedScenario(id, newName) {
  const clean = String(newName || '').trim();
  const next = loadSavedScenarios().map((s) =>
    s.id === id ? { ...s, name: clean || s.name, updatedAt: new Date().toISOString() } : s
  );
  persistScenarios(next);
  return next;
}

export function deleteSavedScenario(id) {
  const next = loadSavedScenarios().filter((s) => s.id !== id);
  persistScenarios(next);
  return next;
}

/**
 * Strictly READ-ONLY snapshot of legacy localStorage saved scenarios.
 * Never modifies or deletes original Phase 6 records.
 */
export function readLegacyLocalScenarios(storage = null) {
  try {
    const store = storage || (typeof globalThis !== 'undefined' ? globalThis.localStorage : null);
    if (!store) return [];
    const raw = store.getItem(SCENARIOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Dual-mode Saved Scenario Repository (Phase 8C.6):
 *  - mode: 'authenticated' -> FastAPI + PostgreSQL via scenarioApi (JWT via apiClient)
 *  - mode: 'demo'          -> Existing Phase 6 localStorage functions (zero backend calls)
 */
export function createScenarioRepository({
  mode = 'demo',
  api = defaultScenarioApi,
  userId = null,
} = {}) {
  if (mode === 'authenticated') {
    if (userId === null || userId === undefined) {
      throw new Error('userId is required for authenticated scenario repository mode.');
    }

    return {
      mode: 'authenticated',
      userId,

      async listByCompany(companyId, options = {}) {
        const list = await api.listScenarios(companyId, options);
        if (!Array.isArray(list)) return [];
        return list.map(fromBackendScenarioDto).filter(Boolean);
      },

      async getById(companyId, scenarioId, options = {}) {
        const dto = await api.getScenario(companyId, scenarioId, options);
        return fromBackendScenarioDto(dto);
      },

      async create(companyId, input, options = {}) {
        const payload = toBackendScenarioCreatePayload(input);
        const dto = await api.createScenario(companyId, payload, options);
        return fromBackendScenarioDto(dto);
      },

      async update(companyId, scenarioId, patch, options = {}) {
        const payload = toBackendScenarioUpdatePayload(patch);
        const dto = await api.updateScenario(companyId, scenarioId, payload, options);
        return fromBackendScenarioDto(dto);
      },

      async remove(companyId, scenarioId, options = {}) {
        await api.deleteScenario(companyId, scenarioId, options);
        return true;
      },
    };
  }

  // Offline / Demo mode — preserves existing Phase 6 localStorage behavior verbatim
  return {
    mode: 'demo',
    userId: null,

    async listByCompany(companyId) {
      return loadSavedScenarios().filter((s) => String(s.companyId) === String(companyId));
    },

    async create(companyId, { year, name, inputs }) {
      const { record } = createSavedScenario({ companyId, year, name, inputs });
      return record;
    },

    async update(_companyId, scenarioId, { name }) {
      const list = renameSavedScenario(scenarioId, name);
      return list.find((s) => String(s.id) === String(scenarioId)) || null;
    },

    async remove(_companyId, scenarioId) {
      deleteSavedScenario(scenarioId);
      return true;
    },
  };
}
