// FinSight Phase 8C.2 — Company Management Frontend Integration Verification Suite
// Run with: node phase8c2_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  AUTH_SELECTED_COMPANY_PREFIX,
  COMPANIES_STORAGE_KEY,
  createCompanyRepository,
  readLegacyLocalCompanies,
} from './src/services/companyRepository.js';
import {
  fromBackendCompanyDto,
  toBackendCompanyPayload,
} from './src/services/companyMapper.js';
import {
  buildMigrationPlan,
  loadMigrationProgress,
  migrateLegacyCompanies,
} from './src/services/companyMigration.js';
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
    dump: () => Object.fromEntries(m.entries()),
  };
}

function makeMockCompanyApi(initial = [], hooks = {}) {
  let nextId = 100;
  let rows = [...initial];
  return {
    getRows: () => rows,
    async listCompanies(opts) {
      if (hooks.listCompanies) return hooks.listCompanies(opts, rows);
      return [...rows];
    },
    async getCompany(id) {
      const found = rows.find((r) => String(r.id) === String(id));
      if (!found) throw new ApiError('Company not found.', { status: 404 });
      return found;
    },
    async createCompany(payload) {
      if (hooks.createCompany) {
        const override = await hooks.createCompany(payload, rows);
        if (override !== undefined) return override;
      }
      if ('owner_user_id' in payload || 'id' in payload) {
        throw new ApiError('Extra forbidden field', { status: 422 });
      }
      const created = {
        id: nextId++,
        owner_user_id: hooks.ownerUserId ?? 1,
        ...payload,
        created_at: '2026-12-29T10:00:00Z',
        updated_at: '2026-12-29T10:00:00Z',
      };
      rows.push(created);
      return created;
    },
    async updateCompany(id, payload) {
      const idx = rows.findIndex((r) => String(r.id) === String(id));
      if (idx === -1) throw new ApiError('Company not found.', { status: 404 });
      rows[idx] = { ...rows[idx], ...payload, updated_at: '2026-12-29T11:00:00Z' };
      return rows[idx];
    },
    async deleteCompany(id) {
      rows = rows.filter((r) => String(r.id) !== String(id));
      return null;
    },
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.2 — Company Management Integration Tests\n');

  // 1. Mapper tests
  await test('companyMapper transforms DTO <-> payload without leaking owner_user_id', () => {
    const dto = {
      id: 42,
      owner_user_id: 7,
      name: 'Aurum Precision Industries Ltd.',
      industry: 'Industrial Manufacturing',
      description: 'CNC assemblies',
      location: 'Pune, Maharashtra',
      incorporation_year: 1998,
      website: 'https://aurumprecision.demo',
      ticker: 'AURUM',
      created_at: '2026-12-29T00:00:00Z',
      updated_at: '2026-12-29T00:00:00Z',
    };
    const model = fromBackendCompanyDto(dto);
    assert(model.id === '42' && model.backendId === 42, 'stringified UI id + numeric backendId');
    assert(model.ownerUserId === 7 && model.persistenceMode === 'backend', 'metadata preserved');
    assert(Array.isArray(model.financialYears) && model.financialYears.length === 0, 'FY not fabricated');

    const payload = toBackendCompanyPayload({
      id: 'legacy-1',
      ownerUserId: 999,
      name: '  Meridian Corp  ',
      industry: 'Pharma',
      description: '',
      location: 'Mumbai',
      incorporationYear: '2014',
      website: '',
      ticker: 'mrd',
    });
    assert(!('owner_user_id' in payload) && !('id' in payload), 'ownership fields stripped');
    assert(payload.name === 'Meridian Corp' && payload.ticker === 'MRD', 'normalized');
    assert(payload.incorporation_year === 2014 && payload.description === null && payload.website === null, 'nullables mapped');
  });

  // 2. Demo mode repository preserves offline localStorage behavior
  await test('Demo mode repository uses localStorage with zero backend calls', async () => {
    store.clear();
    let apiCalled = false;
    const dummyApi = makeMockCompanyApi([], {
      listCompanies: () => { apiCalled = true; return []; },
    });
    const repo = createCompanyRepository({ mode: 'demo', api: dummyApi });
    const initial = await repo.loadAll();
    assert(initial.length === 4 && !apiCalled, 'demo seeds 4 illustrative companies without API');

    const created = await repo.create({
      name: 'Offline Test Co',
      industry: 'IT',
      location: 'Bengaluru',
      incorporationYear: 2020,
    });
    assert((await repo.loadAll()).some((c) => c.id === created.id), 'demo create persisted');

    const updated = await repo.update(created.id, { location: 'Hyderabad' });
    assert(updated.location === 'Hyderabad', 'demo update persisted');

    await repo.remove(created.id);
    assert(!(await repo.loadAll()).some((c) => c.id === created.id), 'demo delete persisted');
  });

  // 3. Authenticated mode repository CRUD, empty list, offline error, 401
  await test('Authenticated mode uses companyApi for CRUD, empty list, network failure, and 401', async () => {
    const storage = makeMemoryStorage();
    const api = makeMockCompanyApi([], { ownerUserId: 1 });
    const repo = createCompanyRepository({ mode: 'authenticated', api, storage, userId: 1 });

    assert((await repo.loadAll()).length === 0, 'empty backend company list returns []');

    const created = await repo.create({ name: 'Backend Co', industry: 'Energy', incorporationYear: 2015 });
    assert(created.backendId === 100 && created.id === '100', 'created with backend ID');
    repo.saveSelectedId(created.id);
    assert(storage.getItem(`${AUTH_SELECTED_COMPANY_PREFIX}1`) === '100', 'per-user selected ID saved');

    const updated = await repo.update(created.backendId, { name: 'Backend Co Updated', industry: 'Energy' });
    assert(updated.name === 'Backend Co Updated', 'updated via API');

    await repo.remove(created.backendId);
    assert((await repo.loadAll()).length === 0, 'deleted via API');

    // Network unavailable error propagates honestly
    const offlineRepo = createCompanyRepository({
      mode: 'authenticated',
      api: makeMockCompanyApi([], {
        listCompanies: async () => { throw new ApiError('Backend unreachable', { isNetworkError: true }); },
      }),
      storage,
      userId: 1,
    });
    let netErr = null;
    try { await offlineRepo.loadAll(); } catch (e) { netErr = e; }
    assert(netErr?.isNetworkError === true, 'network error surfaced');

    // 401 session expiration propagates honestly
    const expiredRepo = createCompanyRepository({
      mode: 'authenticated',
      api: makeMockCompanyApi([], {
        listCompanies: async () => { throw new ApiError('Expired', { status: 401 }); },
      }),
      storage,
      userId: 1,
    });
    let authErr = null;
    try { await expiredRepo.loadAll(); } catch (e) { authErr = e; }
    assert(authErr?.status === 401 && authErr?.isAuthError, '401 error surfaced');
  });

  // 4. Legacy migration: detect, partial failure, retry without duplicates, preserve original data, ID mapping
  await test('Legacy migration preserves localStorage, handles partial failure, and retries without duplicates', async () => {
    const storage = makeMemoryStorage();
    const legacyRows = [
      { id: 'leg-1', name: 'Alpha Legacy', industry: 'Manufacturing', location: 'Pune', incorporationYear: 2005 },
      { id: 'leg-2', name: 'Beta Legacy', industry: 'Pharma', location: 'Mumbai', incorporationYear: 2010 },
      { id: 'leg-3', name: 'Existing Server Co', industry: 'IT', location: 'Delhi', incorporationYear: 2018 },
    ];
    storage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(legacyRows));
    const originalSnapshot = storage.getItem(COMPANIES_STORAGE_KEY);

    // Read-only detection never modifies localStorage
    const detected = readLegacyLocalCompanies(storage);
    assert(detected.length === 3 && storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'detection read-only');

    const existingBackend = [{ id: '50', backendId: 50, name: 'existing server co', industry: 'IT' }];
    const plan0 = buildMigrationPlan({
      legacyCompanies: detected,
      backendCompanies: existingBackend,
      progress: loadMigrationProgress(1, storage),
    });
    assert(plan0.pendingCount === 2 && plan0.existingCount === 1, 'plan detects 2 pending + 1 existing on server');

    // First attempt: fail Beta Legacy transiently
    let betaShouldFail = true;
    const api = makeMockCompanyApi(
      [{ id: 50, owner_user_id: 1, name: 'existing server co', industry: 'IT' }],
      {
        createCompany: async (payload, rows) => {
          if (payload.name === 'Beta Legacy' && betaShouldFail) {
            throw new ApiError('Temporary 503', { status: 503 });
          }
          const created = {
            id: 200 + rows.length,
            owner_user_id: 1,
            ...payload,
            created_at: '2026-12-29T12:00:00Z',
            updated_at: '2026-12-29T12:00:00Z',
          };
          rows.push(created);
          return created;
        },
      }
    );

    const run1 = await migrateLegacyCompanies({
      userId: 1,
      selectedLegacyIds: ['leg-1', 'leg-2', 'leg-3'],
      legacyCompanies: detected,
      backendCompanies: existingBackend,
      companyApi: api,
      storage,
    });
    assert(run1.migrated.length === 1 && run1.migrated[0].legacyId === 'leg-1', 'Alpha migrated');
    assert(run1.skipped.length === 1 && run1.skipped[0].legacyId === 'leg-3', 'Existing server co skipped (not overwritten)');
    assert(run1.failed.length === 1 && run1.failed[0].legacyId === 'leg-2', 'Beta failed cleanly');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'original localStorage preserved after partial failure');
    assert(run1.progress.mapping['leg-1'] === 201, 'legacyId -> backendId mapping saved for Alpha');

    // Retry ALL 3 after transient failure clears -> Alpha & Existing skipped, ONLY Beta created!
    betaShouldFail = false;
    const run2 = await migrateLegacyCompanies({
      userId: 1,
      selectedLegacyIds: ['leg-1', 'leg-2', 'leg-3'],
      legacyCompanies: detected,
      backendCompanies: api.getRows().map(fromBackendCompanyDto),
      companyApi: api,
      storage,
    });
    assert(run2.migrated.length === 1 && run2.migrated[0].legacyId === 'leg-2', 'ONLY Beta created on retry');
    assert(run2.skipped.length === 2, 'Alpha & Existing skipped on retry (zero duplicates)');
    assert(run2.failed.length === 0, 'zero failures on retry');
    assert(api.getRows().length === 3, 'backend has EXACTLY 3 companies (no duplicates)');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'original localStorage STILL intact');
  });

  // 5. Per-user session isolation (User A vs User B selected company & migration progress)
  await test('User A and User B have isolated selected company IDs and migration progress', () => {
    const storage = makeMemoryStorage();
    const repoA = createCompanyRepository({ mode: 'authenticated', api: makeMockCompanyApi(), storage, userId: 10 });
    const repoB = createCompanyRepository({ mode: 'authenticated', api: makeMockCompanyApi(), storage, userId: 20 });

    repoA.saveSelectedId('101');
    repoB.saveSelectedId('202');
    assert(repoA.loadSelectedId() === '101', 'User A sees own selection');
    assert(repoB.loadSelectedId() === '202', 'User B sees own selection');
    assert(loadMigrationProgress(20, storage).migrated.length === 0, 'User B cannot see User A migration state');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
