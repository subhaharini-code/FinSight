// Saved Scenario DTO <-> Frontend Model Mapper & Validators (Phase 8C.6)
// Mirrors backend `backend/app/schemas/saved_scenario.py` and `src/utils/scenarioEngine.js` exactly.
// Persists ONLY scenario metadata & 8 driver assumptions — never fabricates stored projection results.

import { normalizeBackendFiscalYear } from './financialYearMapper.js';

export const SCENARIO_DRIVER_KEYS = [
  'revenueGrowthPct',
  'cogsShiftPct',
  'opexShiftPct',
  'financeCostShiftPct',
  'debtChangePct',
  'currentAssetsChangePct',
  'currentLiabilitiesChangePct',
  'capexChangePct',
];

export const SCENARIO_PCT_MIN = -100;
export const SCENARIO_PCT_MAX = 500;

export const DEFAULT_ASSUMPTIONS = Object.freeze(
  SCENARIO_DRIVER_KEYS.reduce((acc, key) => {
    acc[key] = 0;
    return acc;
  }, {})
);

/**
 * Validates a single percentage assumption strictly against backend constraints.
 * Rejects null, booleans, NaN, Infinity, non-numeric strings, and out-of-bounds values.
 * Preserves exact 0 and finite decimal values.
 */
export function validateDriverValue(key, rawValue) {
  if (rawValue === null) {
    throw new Error(`${key}: assumption value cannot be null (omit unused keys or pass 0).`);
  }
  if (typeof rawValue === 'boolean') {
    throw new Error(`${key}: boolean values are not valid numbers.`);
  }
  const num = typeof rawValue === 'string' ? (rawValue.trim() === '' ? NaN : Number(rawValue.trim())) : rawValue;
  if (typeof num !== 'number' || !Number.isFinite(num)) {
    throw new Error(`${key}: must be a finite number (NaN/Infinity rejected).`);
  }
  if (num < SCENARIO_PCT_MIN || num > SCENARIO_PCT_MAX) {
    throw new Error(`${key}: must be between ${SCENARIO_PCT_MIN}% and ${SCENARIO_PCT_MAX}%.`);
  }
  return num;
}

/**
 * Converts a backend SavedScenarioResponse DTO into the frontend scenario object shape.
 * Preserves null vs zero and all 8 driver keys verbatim.
 */
export function fromBackendScenarioDto(dto) {
  if (!dto || typeof dto !== 'object') return null;
  const rawAssumptions = dto.assumptions_json && typeof dto.assumptions_json === 'object'
    ? dto.assumptions_json
    : {};

  const inputs = {};
  SCENARIO_DRIVER_KEYS.forEach((key) => {
    const val = rawAssumptions[key];
    if (val === undefined) {
      inputs[key] = 0;
    } else if (val === null) {
      inputs[key] = null; // Preserve null faithfully rather than silently coercing to 0
    } else {
      const parsed = Number(val);
      inputs[key] = Number.isFinite(parsed) ? parsed : null;
    }
  });

  return {
    id: String(dto.id),
    backendId: dto.id,
    companyId: String(dto.company_id),
    backendCompanyId: dto.company_id,
    ownerUserId: dto.owner_user_id ?? null,
    year: dto.base_fiscal_year,
    baseFiscalYear: dto.base_fiscal_year,
    name: String(dto.name || '').trim(),
    inputs,
    createdAt: dto.created_at || null,
    updatedAt: dto.updated_at || null,
    persistenceMode: 'backend',
  };
}

/**
 * Validates and builds a backend SavedScenarioCreateRequest payload.
 * Never includes owner_user_id, company_id, id, or projected results.
 */
export function toBackendScenarioCreatePayload({ name, year, baseFiscalYear, inputs = {} } = {}) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) throw new Error('Scenario name is required.');
  if (cleanName.length > 140) throw new Error('Scenario name must be 140 characters or fewer.');

  const fyRaw = baseFiscalYear ?? year;
  const normalizedFy = normalizeBackendFiscalYear(fyRaw);

  const assumptions = {};
  SCENARIO_DRIVER_KEYS.forEach((key) => {
    if (inputs && Object.prototype.hasOwnProperty.call(inputs, key) && inputs[key] !== undefined) {
      assumptions[key] = validateDriverValue(key, inputs[key]);
    } else {
      assumptions[key] = 0;
    }
  });

  // Reject any unexpected keys passed in `inputs`
  if (inputs && typeof inputs === 'object') {
    const unknown = Object.keys(inputs).filter((k) => !SCENARIO_DRIVER_KEYS.includes(k));
    if (unknown.length > 0) {
      throw new Error(`Unsupported scenario assumption key(s): ${unknown.join(', ')}.`);
    }
  }

  return {
    name: cleanName,
    base_fiscal_year: normalizedFy,
    assumptions_json: assumptions,
  };
}

/**
 * Validates and builds a partial backend SavedScenarioUpdateRequest payload.
 * Preserves omitted fields and omitted driver keys unchanged on the server.
 */
export function toBackendScenarioUpdatePayload({ name, year, baseFiscalYear, inputs } = {}) {
  const payload = {};

  if (name !== undefined) {
    if (name === null) throw new Error('Scenario name cannot be null.');
    const cleanName = String(name).trim();
    if (!cleanName) throw new Error('Scenario name cannot be empty.');
    if (cleanName.length > 140) throw new Error('Scenario name must be 140 characters or fewer.');
    payload.name = cleanName;
  }

  if (baseFiscalYear !== undefined || year !== undefined) {
    const fyRaw = baseFiscalYear !== undefined ? baseFiscalYear : year;
    if (fyRaw === null) throw new Error('Base fiscal year cannot be null.');
    payload.base_fiscal_year = normalizeBackendFiscalYear(fyRaw);
  }

  if (inputs !== undefined) {
    if (inputs === null || typeof inputs !== 'object') {
      throw new Error('Scenario assumptions must be an object.');
    }
    const unknown = Object.keys(inputs).filter((k) => !SCENARIO_DRIVER_KEYS.includes(k));
    if (unknown.length > 0) {
      throw new Error(`Unsupported scenario assumption key(s): ${unknown.join(', ')}.`);
    }
    const patch = {};
    Object.entries(inputs).forEach(([key, val]) => {
      if (val === undefined) return;
      patch[key] = validateDriverValue(key, val);
    });
    if (Object.keys(patch).length > 0) {
      payload.assumptions_json = patch;
    }
  }

  return payload;
}
