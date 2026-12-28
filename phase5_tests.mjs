// FinSight Phase 5 — Credit Risk Assessment & Scoring Engine Verification Suite
// Run with: node phase5_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import {
  RISK_DIMENSIONS,
  classifyRiskScore,
  interpolateRisk,
  assessCreditRiskForYear,
  assessCompanyCreditRiskSeries,
} from './src/utils/creditRiskEngine.js';
import { buildThreeStatementModel } from './src/utils/threeStatements.js';
import { computeCompanyRatioSeries } from './src/utils/financialRatios.js';
import * as repo from './src/services/companyRepository.js';
import { hydrateCompany } from './src/services/financialHydrator.js';

let passed = 0;
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  passed += 1;
};

// 1. Verify dimension weights sum strictly to 1.00 (100%)
const totalWeight = RISK_DIMENSIONS.reduce((sum, d) => sum + d.weight, 0);
assert(Math.abs(totalWeight - 1.0) < 1e-9, `Dimension weights sum to 1.0 (got ${totalWeight})`);
RISK_DIMENSIONS.forEach((d) => {
  const innerSum = d.metrics.reduce((s, m) => s + m.weight, 0);
  assert(Math.abs(innerSum - 1.0) < 1e-9, `${d.id} internal weights sum to 1.0 (got ${innerSum})`);
});

// 2. Verify ALL risk classification boundaries (0–20, 21–40, 41–60, 61–80, 81–100, null)
assert(classifyRiskScore(0).id === 'low' && classifyRiskScore(0).label === 'Low Risk', 'Score 0 -> Low Risk');
assert(classifyRiskScore(20).id === 'low', 'Score 20 -> Low Risk');
assert(classifyRiskScore(21).id === 'moderate' && classifyRiskScore(21).label === 'Moderate Risk', 'Score 21 -> Moderate Risk');
assert(classifyRiskScore(40).id === 'moderate', 'Score 40 -> Moderate Risk');
assert(classifyRiskScore(41).id === 'elevated' && classifyRiskScore(41).label === 'Elevated Risk', 'Score 41 -> Elevated Risk');
assert(classifyRiskScore(60).id === 'elevated', 'Score 60 -> Elevated Risk');
assert(classifyRiskScore(61).id === 'high' && classifyRiskScore(61).label === 'High Risk', 'Score 61 -> High Risk');
assert(classifyRiskScore(80).id === 'high', 'Score 80 -> High Risk');
assert(classifyRiskScore(81).id === 'critical' && classifyRiskScore(81).label === 'Critical Risk', 'Score 81 -> Critical Risk');
assert(classifyRiskScore(100).id === 'critical', 'Score 100 -> Critical Risk');
assert(classifyRiskScore(null).id === 'insufficient', 'Score null -> Insufficient Data');

// 3. Monotonicity check: higher D/E -> higher risk; negative equity -> 98 critical
const deDim = RISK_DIMENSIONS.find((d) => d.id === 'leverage').metrics[0];
assert(interpolateRisk(0.1, deDim.anchors, { lowerIsBetter: true, ratioId: 'debtToEquity' }) <
       interpolateRisk(1.5, deDim.anchors, { lowerIsBetter: true, ratioId: 'debtToEquity' }), 'Higher D/E increases risk');
assert(interpolateRisk(-0.5, deDim.anchors, { lowerIsBetter: true, ratioId: 'debtToEquity' }) === 98, 'Negative equity maps to critical risk 98');

// 4. Deterministic scoring on strong vs stressed companies
const strongModel = buildThreeStatementModel({
  year: 'FY 2025–26',
  threeStatements: {
    source: 'three-statement',
    income: { revenue: 500, cogs: 200, otherOperatingIncome: 10, operatingExpenses: 140, depreciation: 20, financeCosts: 5, taxExpense: 30 },
    balance: {
      cashAndEquivalents: 90, accountsReceivable: 50, inventory: 30, otherCurrentAssets: 10,
      ppe: 200, intangibleAssets: 20, otherNonCurrentAssets: 0,
      accountsPayable: 30, shortTermBorrowings: 10, otherCurrentLiabilities: 20,
      longTermDebt: 40, otherNonCurrentLiabilities: 0,
      shareCapital: 100, retainedEarnings: 200, otherEquity: 0,
    },
    cashFlow: {
      profitBeforeTax: 145, depreciation: 20, workingCapitalChanges: -5, taxesPaid: 30,
      capex: 40, investmentsNet: 0, otherInvesting: 0,
      borrowingsRaised: 0, debtRepaid: 20, equityIssued: 0, dividendsPaid: 20,
      openingCash: 40,
    },
  },
});

const stressedModel = buildThreeStatementModel({
  year: 'FY 2025–26',
  threeStatements: {
    source: 'three-statement',
    income: { revenue: 200, cogs: 150, otherOperatingIncome: 0, operatingExpenses: 45, depreciation: 10, financeCosts: 18, taxExpense: 0 },
    balance: {
      cashAndEquivalents: 5, accountsReceivable: 30, inventory: 25, otherCurrentAssets: 0,
      ppe: 140, intangibleAssets: 0, otherNonCurrentAssets: 0,
      accountsPayable: 40, shortTermBorrowings: 45, otherCurrentLiabilities: 15,
      longTermDebt: 75, otherNonCurrentLiabilities: 0,
      shareCapital: 25, retainedEarnings: 0, otherEquity: 0,
    },
    cashFlow: {
      profitBeforeTax: -23, depreciation: 10, workingCapitalChanges: -5, taxesPaid: 0,
      capex: 5, investmentsNet: 0, otherInvesting: 0,
      borrowingsRaised: 20, debtRepaid: 0, equityIssued: 0, dividendsPaid: 0,
      openingCash: 8,
    },
  },
});

const strongRisk = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([strongModel], { industry: 'Manufacturing' })).latest;
const stressedRisk = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([stressedModel], { industry: 'Manufacturing' })).latest;

assert(strongRisk.status === 'scored' && strongRisk.overallScore <= 20, `Strong firm should be Low Risk (got ${strongRisk.overallScore})`);
assert(stressedRisk.status === 'scored' && stressedRisk.overallScore >= 75, `Stressed firm should be High/Critical Risk (got ${stressedRisk.overallScore})`);
assert(stressedRisk.overallScore > strongRisk.overallScore, 'Higher score strictly means higher risk');

// Verify category contributions sum approximately to overall score
const strongContribSum = strongRisk.categories.reduce((s, c) => s + (c.contribution ?? 0), 0);
assert(Math.abs(strongContribSum - strongRisk.overallScore) <= 2.5, `Contributions sum near overall score (${strongContribSum} vs ${strongRisk.overallScore})`);

// Traceability & explainability checks
assert(strongRisk.positiveIndicators.length > 0, 'Strong firm has positive indicators');
assert(stressedRisk.negativeIndicators.length > 0, 'Stressed firm has negative indicators');
assert(stressedRisk.alerts.some((a) => a.severity === 'critical' || a.severity === 'high'), 'Stressed firm triggers high/critical alert');
assert(stressedRisk.recommendations.length > 0, 'Stressed firm gets improvement recommendations');
assert(stressedRisk.keyRiskDrivers.length === 5, 'All 5 risk drivers reported');

// 5. Missing ratios & insufficient-data handling
const nullRisk = assessCreditRiskForYear(null);
assert(nullRisk.status === 'insufficient-data' && nullRisk.overallScore === null, 'Null bundle -> insufficient-data');

const partialModel = buildThreeStatementModel({
  year: 'FY 2025–26',
  revenue: 100, cogs: 40, operatingExpenses: 20, ebitda: 40,
  depreciation: 5, interestExpense: 3, taxExpense: 7,
  totalAssets: 120, totalLiabilities: 50, shareholdersEquity: 70,
  currentAssets: 40, currentLiabilities: 20, totalDebt: 30, cashAndEquivalents: 12,
});
const partialRisk = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([partialModel], { industry: 'Manufacturing' })).latest;
assert(partialRisk.missingItems.length > 0, 'Missing ratios explicitly recorded');
assert(partialRisk.categories.find((c) => c.id === 'cashFlow').status === 'insufficient-data', 'Cash flow dimension marked insufficient-data when OCF missing');

// 6. Zero denominator handling (debt-free firm: interestCoverage & cashFlowToDebt are zero-denominator, NOT crashed)
const debtFreeModel = buildThreeStatementModel({
  year: 'FY 2025–26',
  threeStatements: {
    source: 'three-statement',
    income: { revenue: 100, cogs: 40, otherOperatingIncome: 0, operatingExpenses: 30, depreciation: 5, financeCosts: 0, taxExpense: 6 },
    balance: {
      cashAndEquivalents: 40, accountsReceivable: 15, inventory: 10, otherCurrentAssets: 5,
      ppe: 50, intangibleAssets: 0, otherNonCurrentAssets: 0,
      accountsPayable: 15, shortTermBorrowings: 0, otherCurrentLiabilities: 5,
      longTermDebt: 0, otherNonCurrentLiabilities: 0,
      shareCapital: 50, retainedEarnings: 50, otherEquity: 0,
    },
    cashFlow: {
      profitBeforeTax: 25, depreciation: 5, workingCapitalChanges: 0, taxesPaid: 6,
      capex: 10, investmentsNet: 0, otherInvesting: 0,
      borrowingsRaised: 0, debtRepaid: 0, equityIssued: 0, dividendsPaid: 4,
      openingCash: 30,
    },
  },
});
const dfRisk = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([debtFreeModel], { industry: 'IT' })).latest;
assert(dfRisk.categories.find((c) => c.id === 'debtServicing').status === 'insufficient-data', 'Zero interest marks debtServicing unscored (not fabricated)');
assert(dfRisk.overallScore !== null && dfRisk.partialCoverage === true, 'Debt-free firm renormalizes across remaining 85% weight with partialCoverage flag');

// 7. Historical score calculations across multiple years
const companies = repo.loadCompanies();
const aurum = hydrateCompany(companies[0]);
assert(aurum.creditRiskEngine.years.length === 3, 'Aurum has 3-year historical risk scores');
assert(aurum.creditRiskEngine.byYear.every((b) => b.overallScore !== null), 'All 3 years scored');

// 8. Immediate recalculation after financial statement edit
const beforeScore = aurum.creditRiskEngine.latest.overallScore;
const fy26 = companies[0].financialYears[companies[0].financialYears.length - 1];
const stressedEdit = {
  year: fy26.year,
  income: { ...fy26.threeStatements.income, operatingExpenses: 140, financeCosts: 22 }, // Crush profit & ICR
  balance: { ...fy26.threeStatements.balance, shortTermBorrowings: 85, longTermDebt: 110, cashAndEquivalents: 6 },
  cashFlow: { ...fy26.threeStatements.cashFlow, workingCapitalChanges: -25 },
};
const editedList = repo.upsertThreeStatementRecord(companies, companies[0].id, stressedEdit, fy26.year);
const afterAurum = hydrateCompany(editedList[0]);
const afterScore = afterAurum.creditRiskEngine.latest.overallScore;
assert(afterScore > beforeScore, `Risk score increased after stressed edit (${beforeScore} -> ${afterScore})`);

// 9. Determinism check (same inputs always yield exact same score)
const runA = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([strongModel], { industry: 'Manufacturing' })).latest.overallScore;
const runB = assessCompanyCreditRiskSeries(computeCompanyRatioSeries([strongModel], { industry: 'Manufacturing' })).latest.overallScore;
assert(runA === runB, 'Risk engine is strictly deterministic');

console.log(`ALL ${passed} PHASE 5 CREDIT RISK ENGINE ASSERTIONS PASSED!`);
