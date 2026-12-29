// FinSight Phase 6 — Benchmarking & Scenario Simulator Verification Suite
// Run with: node phase6_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import * as repo from './src/services/companyRepository.js';
import { hydrateCompany } from './src/services/financialHydrator.js';
import { compareCompanies, findExtremes } from './src/utils/benchmarkingEngine.js';
import {
  SCENARIO_PRESETS,
  runScenarioSimulation,
} from './src/utils/scenarioEngine.js';
import {
  createSavedScenario,
  deleteSavedScenario,
  loadSavedScenarios,
  renameSavedScenario,
} from './src/services/scenarioRepository.js';

let passed = 0;
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  passed += 1;
};

const rawCompanies = repo.loadCompanies();
const hydrated = rawCompanies.map(hydrateCompany);

// 1. Multi-company benchmarking comparison (3 companies, common FY 2025–26)
const bm = compareCompanies({
  companies: hydrated,
  selectedIds: ['aurum-precision', 'veridian-logistics', 'kaveri-medtech'],
  targetYear: 'FY 2025–26',
});
assert(bm.peers.length === 3, 'Compares 3 selected companies');
assert(bm.coreRows.length === 6, 'All 6 core financial metrics compared');
assert(bm.ratioRows.length === 17, 'All 17 Phase 4 ratios compared');
assert(bm.riskCategoryRows.length === 5, 'All 5 Phase 5 risk categories compared');
assert(bm.flags.hasYearMismatch === false, 'No FY mismatch for 3 companies with FY 2025–26');

const revRow = bm.coreRows.find((r) => r.id === 'revenue');
assert(revRow.strongestId === 'kaveri-medtech', 'Highest revenue identified dynamically (Kaveri 318.2)');
assert(revRow.weakestId === 'veridian-logistics', 'Lowest revenue identified dynamically (Veridian 192.4)');

// Lower risk score = strongest!
assert(bm.overallRisk.strongestId === 'kaveri-medtech', 'Lowest risk score identified as strongest');

// 2. Missing data & findExtremes safety
const extMissing = findExtremes([
  { id: 'a', value: null },
  { id: 'b', value: 12 },
], true);
assert(extMissing.strongestId === null && extMissing.weakestId === null, 'Fewer than 2 valid entries returns no extremes');

// 3. Different financial year mismatch detection
const customCo = repo.createCompanyRecord({
  name: 'Older Year Corp',
  industry: 'Industrial Manufacturing',
  location: 'Delhi',
  incorporationYear: 2010,
});
const withOldFy = repo.upsertThreeStatementRecord([customCo], customCo.id, {
  year: 'FY 2022–23',
  income: { revenue: '100', cogs: '40', otherOperatingIncome: '0', operatingExpenses: '30', depreciation: '5', financeCosts: '5', taxExpense: '5' },
  balance: {
    cashAndEquivalents: '20', accountsReceivable: '10', inventory: '10', otherCurrentAssets: '0',
    ppe: '60', intangibleAssets: '0', otherNonCurrentAssets: '0',
    accountsPayable: '10', shortTermBorrowings: '10', otherCurrentLiabilities: '0',
    longTermDebt: '20', otherNonCurrentLiabilities: '0',
    shareCapital: '30', retainedEarnings: '30', otherEquity: '0',
  },
  cashFlow: {
    profitBeforeTax: '20', depreciation: '5', workingCapitalChanges: '0', taxesPaid: '5',
    capex: '10', investmentsNet: '0', otherInvesting: '0',
    borrowingsRaised: '0', debtRepaid: '0', equityIssued: '0', dividendsPaid: '0',
    openingCash: '10',
  },
}, null);
const oldHydrated = hydrateCompany(withOldFy[0]);
const mismatchBm = compareCompanies({
  companies: [...hydrated, oldHydrated],
  selectedIds: ['aurum-precision', oldHydrated.id],
  targetYear: 'FY 2025–26',
});
assert(mismatchBm.flags.hasYearMismatch === true, 'Different FY triggers hasYearMismatch flag');

// 4. Financial institution benchmark suppression guardrail
const bankCo = hydrateCompany(
  repo.createCompanyRecord({
    name: 'Metro Bank Ltd',
    industry: 'Financial Services',
    location: 'Mumbai',
    incorporationYear: 2001,
  })
);
const bankBm = compareCompanies({
  companies: [...hydrated, bankCo],
  selectedIds: ['aurum-precision', bankCo.id],
  targetYear: 'FY 2025–26',
});
assert(bankBm.flags.hasFinancialInstitution === true, 'Bank / FI entity flagged');
assert(bankBm.flags.suppressIndustrialExtremes === true, 'Industrial ranking suppressed when mixed with Bank/FI');

// 5. Scenario Simulator — Base / Optimistic / Pessimistic / Custom & STRICT DOUBLE-ENTRY RECONCILIATION
const aurumRaw = rawCompanies[0];
const fy26 = aurumRaw.financialYears[aurumRaw.financialYears.length - 1];
const fy25 = aurumRaw.financialYears[aurumRaw.financialYears.length - 2];
const snapshotBefore = JSON.stringify(fy26);

const baseSim = runScenarioSimulation({ fyRecord: fy26, priorFyRecord: fy25, industry: aurumRaw.industry, inputs: SCENARIO_PRESETS.base.inputs });
const bullSim = runScenarioSimulation({ fyRecord: fy26, priorFyRecord: fy25, industry: aurumRaw.industry, inputs: SCENARIO_PRESETS.optimistic.inputs });
const bearSim = runScenarioSimulation({ fyRecord: fy26, priorFyRecord: fy25, industry: aurumRaw.industry, inputs: SCENARIO_PRESETS.pessimistic.inputs });

assert(baseSim.supported && bullSim.supported && bearSim.supported, 'All preset scenarios run cleanly');
assert(baseSim.deltas.revenue === 0 && baseSim.deltas.pat === 0, 'Base case has zero deltas');
assert(bullSim.deltas.revenue > 0 && bullSim.deltas.pat > 0, 'Optimistic case boosts Revenue and PAT');
assert(bearSim.deltas.revenue < 0 && bearSim.deltas.pat < 0, 'Pessimistic case reduces Revenue and PAT');

// Balance Sheet MUST balance to exact 0.00 diff AND Cash Flow MUST reconcile to 0.00 diff in ALL presets!
[baseSim, bullSim, bearSim].forEach((sim, idx) => {
  const name = ['Base', 'Optimistic', 'Pessimistic'][idx];
  assert(
    sim.simulatedModel.balance.isBalanced === true && Math.abs(sim.simulatedModel.balance.balanceDiff) < 0.05,
    `${name} simulated Balance Sheet stays balanced (diff=${sim.simulatedModel.balance.balanceDiff})`
  );
  assert(
    sim.simulatedModel.cashFlow.isCashReconciled === true && Math.abs(sim.simulatedModel.cashFlow.cashDiff) < 0.05,
    `${name} simulated Cash Flow stays reconciled (diff=${sim.simulatedModel.cashFlow.cashDiff})`
  );
});

// Risk score recalculation polarity
assert(
  bullSim.simulatedRisk.overallScore <= baseSim.simulatedRisk.overallScore,
  `Optimistic improves/maintains risk (${bullSim.simulatedRisk.overallScore} <= ${baseSim.simulatedRisk.overallScore})`
);
assert(
  bearSim.simulatedRisk.overallScore > baseSim.simulatedRisk.overallScore,
  `Pessimistic worsens risk (${bearSim.simulatedRisk.overallScore} > ${baseSim.simulatedRisk.overallScore})`
);

// Original stored FY record MUST remain completely unchanged (immutable!)
assert(JSON.stringify(fy26) === snapshotBefore, 'Original financial record is 100% unmutated');

// 6. Custom scenario save, reload, rename, delete (localStorage)
const { record: saved1 } = createSavedScenario({
  companyId: 'aurum-precision',
  year: 'FY 2025–26',
  name: 'Rate Shock Stress',
  inputs: { ...SCENARIO_PRESETS.pessimistic.inputs, financeCostShiftPct: 40 },
});
assert(loadSavedScenarios().length === 1 && loadSavedScenarios()[0].name === 'Rate Shock Stress', 'Saved scenario persisted');
renameSavedScenario(saved1.id, 'Severe Rate Shock 2027');
assert(loadSavedScenarios()[0].name === 'Severe Rate Shock 2027', 'Scenario renamed cleanly');
deleteSavedScenario(saved1.id);
assert(loadSavedScenarios().length === 0, 'Scenario deleted cleanly');

console.log(`ALL ${passed} PHASE 6 BENCHMARKING & SCENARIO SIMULATOR ASSERTIONS PASSED!`);
