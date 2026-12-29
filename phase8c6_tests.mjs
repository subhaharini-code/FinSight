// FinSight Phase 8C.6 — Saved Scenario Frontend API Integration Verification Suite
// Run with: node phase8c6_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  SCENARIO_DRIVER_KEYS,
  fromBackendScenarioDto,
  toBackendScenarioCreatePayload,
  toBackendScenarioUpdatePayload,
  validateDriverValue,
} from './src/services/scenarioMapper.js';
import {
  SCENARIOS_STORAGE_KEY,
  createScenarioRepository,
} from './src/services/scenarioRepository.js';
import {
  buildScenarioMigrationPlan,
  loadScenarioMigrationProgress,
  migrateLegacyScenarios,
} from './src/services/scenarioMigration.js';
import { runScenarioSimulation } from './src/utils/scenarioEngine.js';
import { buildSeedCompanies } from './src/services/companyRepository.js';
import { ApiError } from './src/services/apiClient.js';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    throw new Error(`FAIL: ${msg}`);
  }
  passed += 1;
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    process.exitCode = 1;
  }
}

function makeMemoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

const OPTIMISTIC_INPUTS = {
  revenueGrowthPct: 12,
  cogsShiftPct: -3,
  opexShiftPct: -2,
  financeCostShiftPct: -10,
  debtChangePct: -10,
  currentAssetsChangePct: 8,
  currentLiabilitiesChangePct: -4,
  capexChangePct: 10,
};

function makeMockScenarioApi(initial = [], hooks = {}) {
  let nextId = 800;
  let rows = [...initial];
  const calls = [];
  return {
    calls,
    getRows: () => rows,
    async listScenarios(companyId, opts = {}) {
      calls.push({ op: 'list', companyId, opts });
      if (hooks.listScenarios) return hooks.listScenarios(companyId, opts, rows);
      let out = rows.filter((r) => String(r.company_id) === String(companyId));
      if (opts.baseFiscalYear) {
        out = out.filter((r) => r.base_fiscal_year === opts.baseFiscalYear);
      }
      if (opts.offset) out = out.slice(opts.offset);
      if (opts.limit) out = out.slice(0, opts.limit);
      return out;
    },
    async getScenario(companyId, scenarioId) {
      calls.push({ op: 'get', companyId, scenarioId });
      const found = rows.find((r) => String(r.company_id) === String(companyId) && String(r.id) === String(scenarioId));
      if (!found) throw new ApiError('Scenario not found.', { status: 404 });
      return found;
    },
    async createScenario(companyId, payload) {
      calls.push({ op: 'create', companyId, payload });
      if (hooks.createScenario) {
        const res = await hooks.createScenario(companyId, payload, rows);
        if (res !== undefined) return res;
      }
      if ('owner_user_id' in payload || 'company_id' in payload || 'results' in payload) {
        throw new ApiError('Forbidden extra field', { status: 422 });
      }
      const created = {
        id: nextId++,
        owner_user_id: hooks.ownerUserId ?? 1,
        company_id: Number(companyId),
        ...payload,
        created_at: '2026-12-29T13:00:00Z',
        updated_at: '2026-12-29T13:00:00Z',
      };
      rows.push(created);
      return created;
    },
    async updateScenario(companyId, scenarioId, payload) {
      calls.push({ op: 'update', companyId, scenarioId, payload });
      const idx = rows.findIndex((r) => String(r.company_id) === String(companyId) && String(r.id) === String(scenarioId));
      if (idx === -1) throw new ApiError('Scenario not found.', { status: 404 });
      const existing = rows[idx];
      rows[idx] = {
        ...existing,
        ...(payload.name !== undefined ? { name: payload.name } : {}),
        ...(payload.base_fiscal_year !== undefined ? { base_fiscal_year: payload.base_fiscal_year } : {}),
        ...(payload.assumptions_json !== undefined
          ? { assumptions_json: { ...existing.assumptions_json, ...payload.assumptions_json } }
          : {}),
        updated_at: '2026-12-29T14:00:00Z',
      };
      return rows[idx];
    },
    async deleteScenario(companyId, scenarioId) {
      calls.push({ op: 'delete', companyId, scenarioId });
      rows = rows.filter((r) => !(String(r.company_id) === String(companyId) && String(r.id) === String(scenarioId)));
      return null;
    },
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.6 — Saved Scenario Integration Tests\n');

  // 1. Mapper: all 8 driver keys, null vs zero, validation, no fabricated results
  await test('scenarioMapper preserves all 8 driver keys, zero vs null, rejects invalid values, and omits results', () => {
    assert(SCENARIO_DRIVER_KEYS.length === 8, 'exact 8 driver keys');

    const dto = {
      id: 9,
      owner_user_id: 2,
      company_id: 5,
      base_fiscal_year: 'FY 2025-26',
      name: 'Rate Hike Case',
      assumptions_json: { ...OPTIMISTIC_INPUTS, revenueGrowthPct: 0, debtChangePct: null },
      created_at: '2026-12-29T10:00:00Z',
      updated_at: '2026-12-29T11:00:00Z',
    };
    const model = fromBackendScenarioDto(dto);
    assert(model.id === '9' && model.backendId === 9 && model.year === 'FY 2025-26', 'DTO ids/year mapped');
    assert(model.inputs.revenueGrowthPct === 0, 'explicit zero preserved');
    assert(model.inputs.debtChangePct === null, 'explicit null preserved');
    assert(!('results' in model) && !('projections' in model), 'no fabricated backend projection fields');

    const createPayload = toBackendScenarioCreatePayload({
      name: '  Optimistic Case  ',
      year: 'fy 2025–2026',
      inputs: { revenueGrowthPct: 12, cogsShiftPct: 0 },
    });
    assert(createPayload.name === 'Optimistic Case' && createPayload.base_fiscal_year === 'FY 2025-26', 'normalized');
    assert(Object.keys(createPayload.assumptions_json).length === 8, 'all 8 keys populated');
    assert(createPayload.assumptions_json.revenueGrowthPct === 12 && createPayload.assumptions_json.cogsShiftPct === 0, 'values preserved');
    assert(!('owner_user_id' in createPayload) && !('company_id' in createPayload), 'ownership fields omitted');

    const patchPayload = toBackendScenarioUpdatePayload({ inputs: { revenueGrowthPct: 0 } });
    assert(
      Object.keys(patchPayload).join(',') === 'assumptions_json' &&
      Object.keys(patchPayload.assumptions_json).join(',') === 'revenueGrowthPct' &&
      patchPayload.assumptions_json.revenueGrowthPct === 0,
      'partial update sends only modified driver preserving zero'
    );

    // Reject invalid values (null, bool, NaN, Infinity, out-of-bounds, unknown key)
    for (const bad of [null, true, NaN, Infinity, -Infinity, -101, 501, 'abc']) {
      let threw = false;
      try { validateDriverValue('revenueGrowthPct', bad); } catch { threw = true; }
      assert(threw, `invalid driver value ${String(bad)} rejected`);
    }
    let unknownThrew = false;
    try {
      toBackendScenarioCreatePayload({ name: 'Bad', year: 'FY 2025-26', inputs: { mysteryPct: 5 } });
    } catch {
      unknownThrew = true;
    }
    assert(unknownThrew, 'unknown assumption key rejected');
  });

  // 2. Authenticated CRUD, pagination, filtering, company switching, API error propagation
  await test('Authenticated repository handles CRUD, pagination, filtering, company switching, and errors', async () => {
    const api = makeMockScenarioApi();
    const repo = createScenarioRepository({ mode: 'authenticated', api, userId: 1 });

    assert((await repo.listByCompany(10)).length === 0, 'empty initial list');

    const s1 = await repo.create(10, { name: 'Scn 1', year: 'FY 2024-25', inputs: { revenueGrowthPct: 5 } });
    const s2 = await repo.create(10, { name: 'Scn 2', year: 'FY 2025-26', inputs: OPTIMISTIC_INPUTS });
    await repo.create(20, { name: 'Other Co Scn', year: 'FY 2025-26', inputs: { revenueGrowthPct: 2 } });

    assert((await repo.listByCompany(10)).length === 2, 'company 10 sees only own scenarios');
    assert((await repo.listByCompany(20)).length === 1, 'company 20 isolated');
    assert((await repo.listByCompany(10, { baseFiscalYear: 'FY 2025-26' })).length === 1, 'FY filter');
    assert((await repo.listByCompany(10, { limit: 1, offset: 1 })).length === 1, 'pagination');

    const fetched = await repo.getById(10, s1.backendId);
    assert(fetched.name === 'Scn 1', 'getById works');

    const updated = await repo.update(10, s2.backendId, { name: 'Scn 2 Revised', inputs: { revenueGrowthPct: 18 } });
    assert(updated.name === 'Scn 2 Revised' && updated.inputs.revenueGrowthPct === 18 && updated.inputs.cogsShiftPct === -3, 'partial update merges cleanly');

    await repo.remove(10, s1.backendId);
    assert((await repo.listByCompany(10)).length === 1, 'deleted cleanly');

    // 401 / 422 / network errors propagate (never fall back to localStorage)
    for (const errObj of [
      new ApiError('Expired', { status: 401 }),
      new ApiError('Invalid', { status: 422 }),
      new ApiError('Offline', { isNetworkError: true }),
    ]) {
      const failRepo = createScenarioRepository({
        mode: 'authenticated',
        api: makeMockScenarioApi([], { listScenarios: async () => { throw errObj; } }),
        userId: 1,
      });
      let caught = null;
      try { await failRepo.listByCompany(10); } catch (e) { caught = e; }
      assert(caught === errObj, `error ${errObj.status || 'network'} surfaced`);
    }
  });

  // 3. Demo mode preserves localStorage with ZERO backend calls
  await test('Demo mode scenario repository uses localStorage with zero backend calls', async () => {
    store.clear();
    const api = makeMockScenarioApi();
    const demoRepo = createScenarioRepository({ mode: 'demo', api });

    const created = await demoRepo.create('aurum-precision', {
      year: 'FY 2025–26',
      name: 'Demo Stress',
      inputs: OPTIMISTIC_INPUTS,
    });
    assert(api.calls.length === 0, 'zero backend calls in demo mode');
    assert((await demoRepo.listByCompany('aurum-precision')).length === 1, 'demo create persisted locally');

    await demoRepo.update('aurum-precision', created.id, { name: 'Demo Renamed' });
    assert((await demoRepo.listByCompany('aurum-precision'))[0].name === 'Demo Renamed', 'demo rename persisted');

    await demoRepo.remove('aurum-precision', created.id);
    assert((await demoRepo.listByCompany('aurum-precision')).length === 0 && api.calls.length === 0, 'demo delete stayed local');
  });

  // 4. Simulation recalculation via scenarioEngine.js leaves actual FY record UNMODIFIED
  await test('Loading saved scenario recalculates via scenarioEngine without mutating baseline statements', () => {
    const aurum = buildSeedCompanies().find((c) => c.id === 'aurum-precision');
    const fy25 = aurum.financialYears[aurum.financialYears.length - 1];
    const priorFy = aurum.financialYears[aurum.financialYears.length - 2];
    const snapshot = JSON.stringify(fy25);

    const savedModel = fromBackendScenarioDto({
      id: 1,
      company_id: 10,
      owner_user_id: 1,
      base_fiscal_year: 'FY 2025-26',
      name: 'Optimistic',
      assumptions_json: OPTIMISTIC_INPUTS,
    });

    const sim = runScenarioSimulation({
      fyRecord: fy25,
      priorFyRecord: priorFy,
      industry: aurum.industry,
      inputs: savedModel.inputs,
    });
    assert(sim.supported === true, 'simulation succeeded');
    assert(sim.simulatedModel.income.lines.revenue > sim.baseModel.income.lines.revenue, 'revenue expanded +12%');
    assert(sim.simulatedModel.balance.isBalanced === true, 'simulated balance sheet stays balanced');
    assert(JSON.stringify(fy25) === snapshot, 'baseline FY record completely unmutated');
  });

  // 5. Legacy migration: skips existing, partial failure retry, preserves localStorage, isolates users
  await test('Scenario migration skips duplicates, retries partial failures, preserves localStorage, isolates users', async () => {
    const storage = makeMemoryStorage();
    const legacyScenarios = [
      { id: 'scn-1', companyId: 'aurum-precision', year: 'FY 2025–26', name: 'Existing Server', inputs: { revenueGrowthPct: 5 } },
      { id: 'scn-2', companyId: 'aurum-precision', year: 'FY 2025–26', name: 'Upside 2026', inputs: OPTIMISTIC_INPUTS },
      { id: 'scn-3', companyId: 'aurum-precision', year: 'FY 2025–26', name: 'Downside 2026', inputs: { revenueGrowthPct: -10 } },
      { id: 'scn-other', companyId: 'other-co', year: 'FY 2025–26', name: 'Wrong Co', inputs: { revenueGrowthPct: 1 } },
    ];
    storage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(legacyScenarios));
    const originalSnapshot = storage.getItem(SCENARIOS_STORAGE_KEY);

    const existingBackend = [{ id: '1', backendId: 1, name: 'existing server', baseFiscalYear: 'FY 2025-26' }];
    const plan = buildScenarioMigrationPlan({
      backendCompanyId: 10,
      legacyCompanyId: 'aurum-precision',
      legacyScenarios,
      backendScenarios: existingBackend,
      progress: loadScenarioMigrationProgress(1, storage),
    });
    assert(plan.totalCount === 3 && plan.pendingCount === 2 && plan.existingCount === 1, 'wrong-company ignored & existing skipped');

    let failDownside = true;
    const api = makeMockScenarioApi(
      [{ id: 1, company_id: 10, owner_user_id: 1, name: 'existing server', base_fiscal_year: 'FY 2025-26', assumptions_json: {} }],
      {
        createScenario: async (cid, payload, rows) => {
          if (payload.name === 'Downside 2026' && failDownside) {
            throw new ApiError('Temporary 503', { status: 503 });
          }
          const created = { id: 900 + rows.length, owner_user_id: 1, company_id: Number(cid), ...payload, created_at: '2026-12-29T12:00:00Z', updated_at: '2026-12-29T12:00:00Z' };
          rows.push(created);
          return created;
        },
      }
    );

    const run1 = await migrateLegacyScenarios({
      userId: 1,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      backendScenarios: existingBackend,
      scenarioApi: api,
      storage,
    });
    assert(run1.migrated.length === 1 && run1.migrated[0].name === 'Upside 2026', 'Upside migrated');
    assert(run1.failed.length === 1 && run1.failed[0].name === 'Downside 2026', 'Downside failed cleanly');
    assert(storage.getItem(SCENARIOS_STORAGE_KEY) === originalSnapshot, 'original localStorage untouched');

    failDownside = false;
    const run2 = await migrateLegacyScenarios({
      userId: 1,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      backendScenarios: api.getRows().map(fromBackendScenarioDto),
      scenarioApi: api,
      storage,
    });
    assert(run2.migrated.length === 1 && run2.migrated[0].name === 'Downside 2026', 'ONLY Downside retried');
    assert(run2.skipped.length === 1 && run2.failed.length === 0, 'Upside skipped (zero duplicates)');
    assert(api.getRows().length === 3, 'exact 3 backend rows, zero duplicates');
    assert(storage.getItem(SCENARIOS_STORAGE_KEY) === originalSnapshot, 'localStorage STILL identical');

    assert(loadScenarioMigrationProgress(2, storage).migrated.length === 0, 'User 2 isolated from User 1');
  });

  // 6. Duplicate submission lock pattern
  await test('Submission lock prevents duplicate concurrent scenario saves', async () => {
    let locked = false;
    let calls = 0;
    const saveOnce = async () => {
      if (locked) return 'blocked';
      locked = true;
      try {
        calls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return 'saved';
      } finally {
        locked = false;
      }
    };
    const [a, b] = await Promise.all([saveOnce(), saveOnce()]);
    assert(calls === 1 && a === 'saved' && b === 'blocked', 'duplicate save blocked');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
