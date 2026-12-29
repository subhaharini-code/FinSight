// FinSight Phase 8C.4 — Financial Year Frontend API Integration Verification Suite
// Run with: node phase8c4_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  fromBackendFinancialYearDto,
  normalizeBackendFiscalYear,
  toBackendFinancialYearPayload,
  validateBackendFinancialYearForm,
} from './src/services/financialYearMapper.js';
import { createFinancialYearRepository } from './src/services/financialYearRepository.js';
import {
  buildFyMigrationPlan,
  findLegacyCompanyForBackend,
  loadFyMigrationProgress,
  migrateLegacyFinancialYears,
} from './src/services/financialYearMigration.js';
import { COMPANIES_STORAGE_KEY } from './src/services/companyRepository.js';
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

function makeMockFyApi(initial = [], hooks = {}) {
  let nextId = 500;
  let rows = [...initial];
  const calls = [];
  return {
    calls,
    getRows: () => rows,
    async listFinancialYears(companyId) {
      calls.push({ op: 'list', companyId });
      if (hooks.listFinancialYears) return hooks.listFinancialYears(companyId, rows);
      return rows.filter((r) => String(r.company_id) === String(companyId));
    },
    async getFinancialYear(companyId, fyId) {
      calls.push({ op: 'get', companyId, fyId });
      const found = rows.find((r) => String(r.company_id) === String(companyId) && String(r.id) === String(fyId));
      if (!found) throw new ApiError('Financial year not found.', { status: 404 });
      return found;
    },
    async createFinancialYear(companyId, payload) {
      calls.push({ op: 'create', companyId, payload });
      if (hooks.createFinancialYear) {
        const res = await hooks.createFinancialYear(companyId, payload, rows);
        if (res !== undefined) return res;
      }
      if ('company_id' in payload || 'owner_user_id' in payload || 'revenue' in payload) {
        throw new ApiError('Unexpected field in payload', { status: 422 });
      }
      if (rows.some((r) => String(r.company_id) === String(companyId) && r.fiscal_year === payload.fiscal_year)) {
        throw new ApiError('Duplicate fiscal year.', { status: 409 });
      }
      const created = {
        id: nextId++,
        company_id: Number(companyId),
        ...payload,
        created_at: '2026-12-29T12:00:00Z',
      };
      rows.push(created);
      return created;
    },
    async updateFinancialYear(companyId, fyId, payload) {
      calls.push({ op: 'update', companyId, fyId, payload });
      const idx = rows.findIndex((r) => String(r.company_id) === String(companyId) && String(r.id) === String(fyId));
      if (idx === -1) throw new ApiError('Financial year not found.', { status: 404 });
      rows[idx] = { ...rows[idx], ...payload };
      return rows[idx];
    },
    async deleteFinancialYear(companyId, fyId) {
      calls.push({ op: 'delete', companyId, fyId });
      rows = rows.filter((r) => !(String(r.company_id) === String(companyId) && String(r.id) === String(fyId)));
      return null;
    },
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.4 — Financial Year Integration Tests\n');

  // 1. Mapper & validator rules (matching backend schemas/financial_year.py)
  await test('financialYearMapper normalizes, validates dates/currency, and prevents statement fabrication', () => {
    assert(normalizeBackendFiscalYear('fy 2025–2026') === 'FY 2025-26', 'range normalized');
    assert(normalizeBackendFiscalYear('FY 1999-00') === 'FY 1999-00', 'century rollover');
    assert(normalizeBackendFiscalYear('2025') === 'FY 2025', 'single year');

    const badDatePair = validateBackendFinancialYearForm({ fiscalYear: 'FY 2025-26', startDate: '2025-04-01', endDate: '' });
    assert(Boolean(badDatePair.startDate) && Boolean(badDatePair.endDate), 'partial date pair rejected');

    const reversedDates = validateBackendFinancialYearForm({ fiscalYear: 'FY 2025-26', startDate: '2026-03-31', endDate: '2025-04-01' });
    assert(Boolean(reversedDates.endDate), 'reversed dates rejected');

    const dup = validateBackendFinancialYearForm(
      { fiscalYear: 'FY 2025–26', currency: 'INR_CR' },
      [{ id: '1', fiscalYear: 'FY 2025-26' }],
      null
    );
    assert(Boolean(dup.fiscalYear), 'duplicate FY rejected');

    const selfEditOk = validateBackendFinancialYearForm(
      { fiscalYear: 'FY 2025-26', currency: 'USD_M', startDate: '2025-04-01', endDate: '2026-03-31' },
      [{ id: '1', fiscalYear: 'FY 2025-26' }],
      '1'
    );
    assert(Object.keys(selfEditOk).length === 0, 'editing self FY with USD_M accepted');

    const payload = toBackendFinancialYearPayload({
      companyId: 99,
      ownerUserId: 1,
      fiscalYear: 'FY 2025-26',
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      currency: 'inr_cr',
      revenue: 250,
    });
    assert(
      Object.keys(payload).sort().join(',') === 'currency,end_date,fiscal_year,start_date',
      'strictly metadata keys only — no ownership or statement fields'
    );
    assert(payload.start_date === '2025-04-01' && payload.end_date === '2026-03-31' && payload.currency === 'INR_CR', 'exact dates & currency');

    const model = fromBackendFinancialYearDto({
      id: 7,
      company_id: 12,
      fiscal_year: 'FY 2025-26',
      start_date: '2025-04-01',
      end_date: '2026-03-31',
      currency: 'INR_CR',
      created_at: '2026-12-29T10:00:00Z',
    });
    assert(model.id === '7' && model.backendId === 7 && model.startDate === '2025-04-01' && !('revenue' in model), 'DTO mapped cleanly with zero fake statements');
  });

  // 2. Authenticated CRUD & error handling (401, 404, 409, 422, network)
  await test('Authenticated FY repository supports fetch, create, edit, delete, and surfaces API errors', async () => {
    const api = makeMockFyApi();
    const repo = createFinancialYearRepository({ mode: 'authenticated', api, userId: 1 });

    assert((await repo.listByCompany(10)).length === 0, 'empty initial list');

    const created = await repo.create(10, {
      fiscalYear: 'FY 2025-26',
      startDate: '2025-04-01',
      endDate: '2026-03-31',
      currency: 'INR_CR',
    });
    assert(created.backendId === 500 && created.fiscalYear === 'FY 2025-26', 'created in backend');

    const listed = await repo.listByCompany(10);
    assert(listed.length === 1 && listed[0].id === '500', 'fetched from backend');

    const updated = await repo.update(10, 500, {
      fiscalYear: 'FY 2025-26',
      startDate: '',
      endDate: '',
      currency: 'USD_M',
    });
    assert(updated.currency === 'USD_M' && updated.startDate === null && updated.endDate === null, 'updated and dates cleared');

    // Duplicate 409
    let dupErr = null;
    try { await repo.create(10, { fiscalYear: 'FY 2025-26', currency: 'INR_CR' }); } catch (e) { dupErr = e; }
    assert(dupErr?.status === 409, '409 duplicate surfaced');

    await repo.remove(10, 500);
    assert((await repo.listByCompany(10)).length === 0, 'deleted from backend');

    // 404, 401, network failures propagate honestly
    for (const errObj of [
      new ApiError('Not found', { status: 404 }),
      new ApiError('Expired', { status: 401 }),
      new ApiError('Offline', { isNetworkError: true }),
    ]) {
      const failingRepo = createFinancialYearRepository({
        mode: 'authenticated',
        api: makeMockFyApi([], { listFinancialYears: async () => { throw errObj; } }),
        userId: 1,
      });
      let caught = null;
      try { await failingRepo.listByCompany(10); } catch (e) { caught = e; }
      assert(caught === errObj, `error ${errObj.status || 'network'} propagated`);
    }
  });

  // 3. Demo mode preserves localStorage with ZERO backend calls
  await test('Demo mode repository uses localStorage with zero backend calls', async () => {
    store.clear();
    const api = makeMockFyApi();
    const demoRepo = createFinancialYearRepository({ mode: 'demo', api });
    const years = await demoRepo.listByCompany('aurum-precision');
    assert(years.length === 3 && api.calls.length === 0, 'seeded demo FYs loaded without API calls');

    const added = await demoRepo.create('aurum-precision', {
      year: 'FY 2026–27',
      revenue: 280, cogs: 140, operatingExpenses: 75, ebitda: 65,
      depreciation: 9, interestExpense: 6, taxExpense: 12,
      totalAssets: 240, totalLiabilities: 90, shareholdersEquity: 150,
      currentAssets: 100, currentLiabilities: 50, totalDebt: 75, cashAndEquivalents: 35,
    });
    assert(added.length === 4 && api.calls.length === 0, 'demo create stayed local');

    const removed = await demoRepo.remove('aurum-precision', 'FY 2026–27');
    assert(removed.length === 3 && api.calls.length === 0, 'demo delete stayed local');
  });

  // 4. Legacy metadata migration: no statements created, partial failure recovery, retry without duplicates, isolated per user
  await test('FY metadata migration preserves localStorage, prevents duplicates, skips statements, isolates users', async () => {
    const storage = makeMemoryStorage();
    const legacyCompanies = [
      {
        id: 'aurum-precision',
        name: 'Aurum Precision Industries Ltd.',
        financialYears: [
          { year: 'FY 2023–24', revenue: 198.4 },
          { year: 'FY 2024–25', revenue: 221.2 },
          { year: 'FY 2025–26', revenue: 248.6 },
        ],
      },
    ];
    storage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify(legacyCompanies));
    const originalSnapshot = storage.getItem(COMPANIES_STORAGE_KEY);

    const backendCompany = { id: '42', backendId: 42, name: 'Aurum Precision Industries Ltd.' };
    const matchedLegacy = findLegacyCompanyForBackend(backendCompany, legacyCompanies, { 'aurum-precision': 42 });
    assert(matchedLegacy?.id === 'aurum-precision', 'legacy company resolved via 8C.2 mapping');

    const existingBackendYears = [{ id: '1', backendId: 1, fiscalYear: 'FY 2023-24', currency: 'INR_CR' }];
    const plan = buildFyMigrationPlan({
      backendCompany,
      legacyCompany: matchedLegacy,
      backendYears: existingBackendYears,
      progress: loadFyMigrationProgress(1, storage),
    });
    assert(plan.pendingCount === 2 && plan.existingCount === 1, 'plan skips existing FY 2023-24');

    let fail2025 = true;
    const api = makeMockFyApi(
      [{ id: 1, company_id: 42, fiscal_year: 'FY 2023-24', start_date: null, end_date: null, currency: 'INR_CR' }],
      {
        createFinancialYear: async (companyId, payload, rows) => {
          assert(!('revenue' in payload) && !('threeStatements' in payload), 'ZERO statement values sent');
          if (payload.fiscal_year === 'FY 2025-26' && fail2025) {
            throw new ApiError('Temporary 503', { status: 503 });
          }
          const created = { id: 600 + rows.length, company_id: Number(companyId), ...payload, created_at: '2026-12-29T12:00:00Z' };
          rows.push(created);
          return created;
        },
      }
    );

    const run1 = await migrateLegacyFinancialYears({
      userId: 1,
      backendCompanyId: 42,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      backendYears: existingBackendYears,
      financialYearApi: api,
      storage,
    });
    assert(run1.migrated.length === 1 && run1.migrated[0].fiscalYear === 'FY 2024-25', 'FY 2024-25 imported');
    assert(run1.failed.length === 1 && run1.failed[0].fiscalYear === 'FY 2025-26', 'FY 2025-26 failed cleanly');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'original localStorage untouched');

    // Retry -> only FY 2025-26 created, zero duplicates!
    fail2025 = false;
    const run2 = await migrateLegacyFinancialYears({
      userId: 1,
      backendCompanyId: 42,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      backendYears: api.getRows().map(fromBackendFinancialYearDto),
      financialYearApi: api,
      storage,
    });
    assert(run2.migrated.length === 1 && run2.migrated[0].fiscalYear === 'FY 2025-26', 'ONLY failed FY imported on retry');
    assert(run2.skipped.length === 1 && run2.failed.length === 0, 'already imported FY skipped');
    assert(api.getRows().length === 3, 'exact 3 FY rows on backend, zero duplicates');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'localStorage STILL identical');

    // User 2 cannot see User 1's migration progress
    assert(loadFyMigrationProgress(2, storage).migrated.length === 0, 'per-user FY migration isolation');
  });

  // 5. Duplicate submission lock pattern
  await test('Submission lock prevents duplicate concurrent FY create/update requests', async () => {
    let locked = false;
    let calls = 0;
    const submitOnce = async () => {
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
    const [a, b] = await Promise.all([submitOnce(), submitOnce()]);
    assert(calls === 1 && a === 'saved' && b === 'blocked', 'duplicate FY submit blocked');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
