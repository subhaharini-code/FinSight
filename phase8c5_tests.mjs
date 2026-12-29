// FinSight Phase 8C.5 — Three Financial Statements Frontend API Integration Tests
// Run with: node phase8c5_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  addDecimalStrings,
  assembleBackendFyRecord,
  fromBackendBalanceDto,
  fromBackendCashFlowDto,
  fromBackendIncomeDto,
  toBackendBalancePayload,
  toBackendCashFlowPayload,
  toBackendIncomePayload,
} from './src/services/statementMapper.js';
import { createStatementRepository } from './src/services/statementRepository.js';
import {
  buildStmtMigrationPlan,
  loadStmtMigrationProgress,
  migrateLegacyStatements,
} from './src/services/statementMigration.js';
import { hydrateCompany } from './src/services/financialHydrator.js';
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

// Reconciled Aurum Precision FY 2025-26 backend DTOs (exact Numeric(18, 4) strings)
const AURUM_INC_DTO = {
  id: 1,
  financial_year_id: 10,
  revenue: '248.6000',
  cogs: '125.8000',
  other_operating_income: '6.8000',
  operating_expenses: '76.4000',
  depreciation_amortization: '8.3000',
  finance_costs: '6.5000',
  tax_expense: '2.2000',
  computed: { gross_profit: '122.8000', ebitda: '53.2000', ebit: '44.9000', pbt: '38.4000', pat: '36.2000' },
};

const AURUM_BS_DTO = {
  id: 2,
  financial_year_id: 10,
  cash_and_equivalents: '28.9000',
  accounts_receivable: '32.7000',
  inventory: '28.4000',
  other_current_assets: '0.0000',
  property_plant_equipment: '112.6000',
  other_non_current_assets: '15.2000',
  accounts_payable: '13.8000',
  short_term_debt: '20.6000',
  other_current_liabilities: '5.5000',
  long_term_debt: '48.1000',
  other_non_current_liabilities: '0.0000',
  share_capital: '25.0000',
  retained_earnings: '86.8000',
  other_equity: '18.0000',
  computed: {
    total_current_assets: '90.0000',
    total_non_current_assets: '127.8000',
    total_assets: '217.8000',
    total_current_liabilities: '39.9000',
    total_non_current_liabilities: '48.1000',
    total_liabilities: '88.0000',
    total_equity: '129.8000',
    total_debt: '68.7000',
  },
};

const AURUM_CF_DTO = {
  id: 3,
  financial_year_id: 10,
  pbt: '38.4000',
  depreciation_amortization: '8.3000',
  working_capital_changes: '-2.3000',
  taxes_paid: '2.6000',
  capex: '17.1000',
  net_investments: '-3.5000',
  other_investing: '0.8000',
  borrowings_raised: '4.0000',
  debt_repaid: '15.5000',
  equity_issued: '0.0000',
  dividends: '3.5000',
  opening_cash: '21.9000',
  closing_cash: '28.9000',
};

function makeMockStatementApi(hooks = {}) {
  const calls = [];
  const data = { income: new Map(), balance: new Map(), cashFlow: new Map() };
  const key = (cid, fyId) => `${cid}:${fyId}`;

  return {
    calls,
    data,
    async getIncomeStatement(cid, fyId) {
      calls.push({ op: 'getIncome', cid, fyId });
      if (hooks.getIncome) return hooks.getIncome(cid, fyId);
      const v = data.income.get(key(cid, fyId));
      if (!v) throw new ApiError('Income statement not found', { status: 404 });
      return v;
    },
    async upsertIncomeStatement(cid, fyId, payload) {
      calls.push({ op: 'upsertIncome', cid, fyId, payload });
      if (hooks.upsertIncome) return hooks.upsertIncome(cid, fyId, payload);
      data.income.set(key(cid, fyId), payload);
      return payload;
    },
    async deleteIncomeStatement(cid, fyId) {
      calls.push({ op: 'deleteIncome', cid, fyId });
      data.income.delete(key(cid, fyId));
      return null;
    },
    async getBalanceSheet(cid, fyId) {
      calls.push({ op: 'getBalance', cid, fyId });
      if (hooks.getBalance) return hooks.getBalance(cid, fyId);
      const v = data.balance.get(key(cid, fyId));
      if (!v) throw new ApiError('Balance sheet not found', { status: 404 });
      return v;
    },
    async upsertBalanceSheet(cid, fyId, payload) {
      calls.push({ op: 'upsertBalance', cid, fyId, payload });
      if (hooks.upsertBalance) return hooks.upsertBalance(cid, fyId, payload);
      data.balance.set(key(cid, fyId), payload);
      return payload;
    },
    async deleteBalanceSheet(cid, fyId) {
      calls.push({ op: 'deleteBalance', cid, fyId });
      data.balance.delete(key(cid, fyId));
      return null;
    },
    async getCashFlowStatement(cid, fyId) {
      calls.push({ op: 'getCashFlow', cid, fyId });
      if (hooks.getCashFlow) return hooks.getCashFlow(cid, fyId);
      const v = data.cashFlow.get(key(cid, fyId));
      if (!v) throw new ApiError('Cash flow statement not found', { status: 404 });
      return v;
    },
    async upsertCashFlowStatement(cid, fyId, payload) {
      calls.push({ op: 'upsertCashFlow', cid, fyId, payload });
      if (hooks.upsertCashFlow) return hooks.upsertCashFlow(cid, fyId, payload);
      data.cashFlow.set(key(cid, fyId), payload);
      return payload;
    },
    async deleteCashFlowStatement(cid, fyId) {
      calls.push({ op: 'deleteCashFlow', cid, fyId });
      data.cashFlow.delete(key(cid, fyId));
      return null;
    },
  };
}

async function main() {
  console.log('\nFinSight Phase 8C.5 — Three Financial Statements Integration Tests\n');

  // 1. Exact Decimal math & NULL vs ZERO across all 3 mappers
  await test('statementMapper preserves exact Decimal strings, NULL vs zero, and BigInt addition', () => {
    assert(addDecimalStrings('0.1001', '0.2002') === '0.3003', 'exact decimal addition without float drift');
    assert(addDecimalStrings(null, null) === null, 'null + null stays null');
    assert(addDecimalStrings('4.8000', '10.4000') === '15.2000', 'intangible folding exact');

    // Income round-trip with null & zero
    const incModel = fromBackendIncomeDto({
      revenue: '99999999999999.1234',
      cogs: '0.0000',
      other_operating_income: null,
      depreciation_amortization: '8.3000',
      finance_costs: '6.5000',
      tax_expense: '-1.5000',
    });
    assert(incModel.revenue === '99999999999999.1234', 'large Decimal preserved');
    assert(incModel.cogs === '0.0000', 'zero preserved distinctly');
    assert(incModel.otherOperatingIncome === null, 'null preserved distinctly');
    assert(incModel.taxExpense === '-1.5000', 'negative tax credit preserved');

    const incPayload = toBackendIncomePayload(incModel);
    assert(incPayload.depreciation_amortization === '8.3000' && incPayload.other_operating_income === null, 'income payload keys match backend');

    // Balance sheet round-trip folding intangibleAssets exactly
    const bsPayload = toBackendBalancePayload({
      cashAndEquivalents: '28.9000',
      ppe: '112.6000',
      intangibleAssets: '10.4000',
      otherNonCurrentAssets: '4.8000',
      shortTermBorrowings: '0.0000',
      inventory: null,
    });
    assert(bsPayload.other_non_current_assets === '15.2000', 'intangibles folded precisely into other_non_current_assets');
    assert(bsPayload.short_term_debt === '0.0000' && bsPayload.inventory === null, 'BS zero vs null preserved');

    const bsFrom = fromBackendBalanceDto(AURUM_BS_DTO);
    assert(bsFrom.intangibleAssets === '0.0000' && bsFrom.otherNonCurrentAssets === '15.2000', 'BS backend mapping preserves exact total NCA');
    assert(fromBackendBalanceDto({ other_non_current_assets: null }).intangibleAssets === null, 'missing NCA stays null');

    // Cash flow round-trip
    const cfFrom = fromBackendCashFlowDto(AURUM_CF_DTO);
    assert(cfFrom.profitBeforeTax === '38.4000' && cfFrom.workingCapitalChanges === '-2.3000' && cfFrom.equityIssued === '0.0000', 'CF mapping exact');
    const cfPayload = toBackendCashFlowPayload(cfFrom);
    assert(cfPayload.depreciation_amortization === '8.3000' && cfPayload.dividends === '3.5000' && cfPayload.closing_cash === '28.9000', 'CF payload keys match backend');
  });

  // 2. Hydration + Phase 3–5 calculation integration & NO fabricated empty statements
  await test('assembleBackendFyRecord hydrates into Phase 3–5 engines with exact reconciliation', () => {
    const emptyFy = assembleBackendFyRecord({
      financialYear: { id: 10, fiscalYear: 'FY 2025-26' },
      incomeDto: null,
      balanceDto: null,
      cashFlowDto: null,
    });
    assert(emptyFy === null, 'FY with zero statements returns null (no fabricated zeros)');

    const fyRec = assembleBackendFyRecord({
      financialYear: { id: 10, fiscalYear: 'FY 2025-26', startDate: '2025-04-01', endDate: '2026-03-31', currency: 'INR_CR' },
      incomeDto: AURUM_INC_DTO,
      balanceDto: AURUM_BS_DTO,
      cashFlowDto: AURUM_CF_DTO,
    });
    assert(fyRec.threeStatements.source === 'backend-postgresql', 'source tagged accurately');

    const hydrated = hydrateCompany({
      id: '1',
      backendId: 1,
      name: 'Aurum Precision Test',
      industry: 'Industrial Manufacturing',
      financialYears: [fyRec],
    });
    const ts = hydrated.latestThreeStatement;
    assert(ts.income.lines.pat === 36.2, `expected PAT 36.2, got ${ts.income.lines.pat}`);
    assert(ts.balance.lines.totalAssets === 217.8 && ts.balance.isBalanced === true, 'balance sheet balanced to 0.00');
    assert(ts.cashFlow.lines.ocf === 41.8 && ts.cashFlow.isCashReconciled === true, 'cash flow reconciled to 0.00');
    assert(hydrated.ratioEngine.latest !== null && hydrated.creditRiskEngine.latest !== null, 'ratios & credit risk engines hydrated cleanly');
  });

  // 3. Authenticated repository fetch (404 -> null, 401/500/network -> throw), upsert order, delete
  await test('Authenticated statement repository treats 404 as null, propagates real errors, saves sequentially, deletes independently', async () => {
    const api = makeMockStatementApi();
    const repo = createStatementRepository({ mode: 'authenticated', api, userId: 1 });

    // 404 for all 3 -> returns nulls (not an error)
    const empty = await repo.fetchAllForYear(1, 10);
    assert(empty.incomeDto === null && empty.balanceDto === null && empty.cashFlowDto === null, '404 maps to null');

    // Sequential upsert order: Income -> Balance -> Cash Flow
    await repo.upsertAllForYear(1, 10, {
      income: fromBackendIncomeDto(AURUM_INC_DTO),
      balance: fromBackendBalanceDto(AURUM_BS_DTO),
      cashFlow: fromBackendCashFlowDto(AURUM_CF_DTO),
    });
    const upsertOps = api.calls.slice(-3).map((c) => c.op);
    assert(upsertOps.join(',') === 'upsertIncome,upsertBalance,upsertCashFlow', 'sequential upsert order preserved');

    // Independent deletes
    await repo.deleteBalance(1, 10);
    const afterDel = await repo.fetchAllForYear(1, 10);
    assert(afterDel.incomeDto !== null && afterDel.balanceDto === null && afterDel.cashFlowDto !== null, 'independent BS delete');

    // 401 / 500 / network errors MUST throw (no silent demo fallback)
    for (const errObj of [
      new ApiError('Expired', { status: 401 }),
      new ApiError('Server Error', { status: 500 }),
      new ApiError('Offline', { isNetworkError: true }),
    ]) {
      const failRepo = createStatementRepository({
        mode: 'authenticated',
        api: makeMockStatementApi({ getIncome: async () => { throw errObj; } }),
        userId: 1,
      });
      let caught = null;
      try { await failRepo.fetchAllForYear(1, 10); } catch (e) { caught = e; }
      assert(caught === errObj, `error ${errObj.status || 'network'} propagated honestly`);
    }
  });

  // 4. Demo mode makes ZERO API calls and preserves localStorage
  await test('Demo mode statement repository uses localStorage with zero backend calls', async () => {
    store.clear();
    const api = makeMockStatementApi();
    const demoRepo = createStatementRepository({ mode: 'demo', api });
    const next = await demoRepo.saveAllForYear('aurum-precision', {
      year: 'FY 2026–27',
      income: fromBackendIncomeDto(AURUM_INC_DTO),
      balance: fromBackendBalanceDto(AURUM_BS_DTO),
      cashFlow: fromBackendCashFlowDto(AURUM_CF_DTO),
    });
    assert(api.calls.length === 0, 'zero backend calls in demo mode');
    assert(next.find((c) => c.id === 'aurum-precision').financialYears.some((y) => y.year === 'FY 2026–27'), 'demo save persisted locally');
  });

  // 5. Legacy statement migration: skips existing, preserves localStorage, handles partial failure, retries safely, isolates users
  await test('Statement migration skips existing server rows, retries partial failures, preserves localStorage, isolates users', async () => {
    const storage = makeMemoryStorage();
    const legacyCompany = {
      id: 'aurum-precision',
      name: 'Aurum Precision',
      financialYears: [
        {
          year: 'FY 2025–26',
          threeStatements: {
            income: fromBackendIncomeDto(AURUM_INC_DTO),
            balance: fromBackendBalanceDto(AURUM_BS_DTO),
            cashFlow: fromBackendCashFlowDto(AURUM_CF_DTO),
          },
        },
        {
          // Summary-only row without threeStatements -> MUST NOT fabricate statements!
          year: 'FY 2024–25',
          revenue: 221.2,
        },
      ],
    };
    storage.setItem(COMPANIES_STORAGE_KEY, JSON.stringify([legacyCompany]));
    const originalSnapshot = storage.getItem(COMPANIES_STORAGE_KEY);

    const plan = buildStmtMigrationPlan({
      backendCompanyId: 1,
      backendFinancialYears: [{ id: 10, backendId: 10, fiscalYear: 'FY 2025-26' }],
      legacyCompany,
      existingStatementsByFy: { 10: { incomeDto: AURUM_INC_DTO, balanceDto: null, cashFlowDto: null } },
      progress: loadStmtMigrationProgress(1, storage),
    });
    assert(plan.totalCount === 3 && plan.pendingCount === 2 && plan.existingCount === 1, 'existing IS skipped, summary-only FY ignored');

    let failCf = true;
    const api = makeMockStatementApi({
      upsertCashFlow: async () => {
        if (failCf) throw new ApiError('Temporary 503', { status: 503 });
        return AURUM_CF_DTO;
      },
    });

    const run1 = await migrateLegacyStatements({
      userId: 1,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      statementApi: api,
      storage,
    });
    assert(run1.migrated.length === 1 && run1.migrated[0].section === 'balance', 'BS migrated');
    assert(run1.failed.length === 1 && run1.failed[0].section === 'cashFlow', 'CF failed cleanly');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'original localStorage untouched');

    failCf = false;
    const run2 = await migrateLegacyStatements({
      userId: 1,
      selectedMapKeys: plan.items.filter((i) => i.selectable).map((i) => i.mapKey),
      planItems: plan.items,
      statementApi: api,
      storage,
    });
    assert(run2.migrated.length === 1 && run2.migrated[0].section === 'cashFlow', 'ONLY CF retried');
    assert(run2.skipped.length === 1 && run2.failed.length === 0, 'already migrated BS skipped (zero duplicates)');
    assert(storage.getItem(COMPANIES_STORAGE_KEY) === originalSnapshot, 'localStorage STILL identical');

    // Per-user isolation
    assert(loadStmtMigrationProgress(2, storage).migrated.length === 0, 'User 2 isolated from User 1 statement migration');
  });

  console.log(`\nSUMMARY: ${passed} assertions passed, ${failed} failed.\n`);
}

main();
