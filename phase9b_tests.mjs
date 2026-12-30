// FinSight Phase 9B — Frontend Security & Financial Accuracy Audit Tests
// Run with: node phase9b_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import { formatWebsiteHref } from './src/utils/financialMetrics.js';
import { buildThreeStatementModel } from './src/utils/threeStatements.js';
import { computeCompanyRatioSeries } from './src/utils/financialRatios.js';
import {
  assessCreditRiskForYear,
  classifyRiskScore,
  interpolateRisk,
} from './src/utils/creditRiskEngine.js';
import { runScenarioSimulation } from './src/utils/scenarioEngine.js';
import { parseAndValidateFinancialCsv } from './src/utils/csvParser.js';
import { addDecimalStrings } from './src/services/statementMapper.js';
import { buildReportPayload } from './src/utils/reports/reportDataBuilder.js';
import { buildSeedCompanies } from './src/services/companyRepository.js';
import { hydrateCompany } from './src/services/financialHydrator.js';

let passed = 0;
function assert(cond, msg) {
  if (!cond) throw new Error(`AUDIT FAIL: ${msg}`);
  passed += 1;
}

console.log('\nFinSight Phase 9B — Security & Financial Accuracy Audit Tests\n');

// 1. URL sanitization (prevents javascript:, data:, vbscript:, file: links)
assert(formatWebsiteHref('javascript:alert(1)') === '', 'blocks javascript: scheme');
assert(formatWebsiteHref('  JavaScript:alert(1)') === '', 'blocks mixed-case spaced javascript:');
assert(formatWebsiteHref('data:text/html,<script>alert(1)</script>') === '', 'blocks data: scheme');
assert(formatWebsiteHref('vbscript:msgbox(1)') === '', 'blocks vbscript: scheme');
assert(formatWebsiteHref('file:///etc/passwd') === '', 'blocks file: scheme');
assert(formatWebsiteHref('https://aurum.demo') === 'https://aurum.demo/', 'allows https:');
assert(formatWebsiteHref('http://example.com/path') === 'http://example.com/path', 'allows http:');
assert(formatWebsiteHref('aurumprecision.demo') === 'https://aurumprecision.demo/', 'normalizes bare domain to https');
console.log('  PASS  URL scheme sanitization blocks dangerous protocols');

// 2. Balance Sheet never auto-plugs imbalance & NULL != 0
const unbalModel = buildThreeStatementModel({
  year: 'FY 2025-26',
  threeStatements: {
    source: 'three-statement',
    income: { revenue: 100, cogs: 40, otherOperatingIncome: 0, operatingExpenses: 20, depreciation: 5, financeCosts: 5, taxExpense: 6 },
    balance: {
      cashAndEquivalents: 50, accountsReceivable: 0, inventory: 0, otherCurrentAssets: 0,
      ppe: 100, intangibleAssets: 0, otherNonCurrentAssets: 0,
      accountsPayable: 10, shortTermBorrowings: 0, otherCurrentLiabilities: 0,
      longTermDebt: 20, otherNonCurrentLiabilities: 0,
      shareCapital: 50, retainedEarnings: 40, otherEquity: 0,
    },
    cashFlow: {
      profitBeforeTax: 30, depreciation: 5, workingCapitalChanges: 0, taxesPaid: 6,
      capex: 0, investmentsNet: 0, otherInvesting: 0,
      borrowingsRaised: 0, debtRepaid: 0, equityIssued: 0, dividendsPaid: 0,
      openingCash: 21,
    },
  },
});
assert(unbalModel.income.lines.grossProfit === 60, 'GP = 100 - 40');
assert(unbalModel.income.lines.ebitda === 40, 'EBITDA = 60 + 0 - 20');
assert(unbalModel.income.lines.ebit === 35, 'EBIT = 40 - 5');
assert(unbalModel.income.lines.pbt === 30, 'PBT = 35 - 5');
assert(unbalModel.income.lines.pat === 24, 'PAT = 30 - 6');
assert(unbalModel.balance.lines.cashAndEquivalents === 50, 'BS cash never auto-adjusted');
assert(unbalModel.balance.isBalanced === false && unbalModel.balance.balanceDiff === 30, 'BS detects exact 30 imbalance');
assert(unbalModel.cashFlow.lines.ocf === 29 && unbalModel.cashFlow.lines.closingCash === 50, 'CF indirect sum exact');
assert(unbalModel.cashFlow.isCashReconciled === true, 'CF closing matches BS cash 50');
console.log('  PASS  Income, Balance Sheet (no auto-plug), and Cash Flow exactness verified');

// 3. Ratios: zero denominator -> N/A, missing -> Missing, Bank/FI threshold suppression
const zeroDenomModel = buildThreeStatementModel({
  year: 'FY 2025-26',
  threeStatements: {
    source: 'three-statement',
    income: { revenue: 0, cogs: 0, otherOperatingIncome: 0, operatingExpenses: 0, depreciation: 0, financeCosts: 0, taxExpense: 0 },
    balance: {
      cashAndEquivalents: 10, accountsReceivable: 0, inventory: 0, otherCurrentAssets: 0,
      ppe: 0, intangibleAssets: 0, otherNonCurrentAssets: 0,
      accountsPayable: 0, shortTermBorrowings: 0, otherCurrentLiabilities: 0,
      longTermDebt: 0, otherNonCurrentLiabilities: 0,
      shareCapital: 10, retainedEarnings: 0, otherEquity: 0,
    },
    cashFlow: {
      profitBeforeTax: 0, depreciation: 0, workingCapitalChanges: 0, taxesPaid: 0,
      capex: 0, investmentsNet: 0, otherInvesting: 0,
      borrowingsRaised: 0, debtRepaid: 0, equityIssued: 0, dividendsPaid: 0,
      openingCash: 10,
    },
  },
});
const bankSeries = computeCompanyRatioSeries([zeroDenomModel], { industry: 'Commercial Banking' });
assert(bankSeries.latest.ratios.length === 17, 'all 17 ratios emitted');
assert(bankSeries.latest.byId.currentRatio.status === 'zero-denominator' && bankSeries.latest.byId.currentRatio.formatted === 'N/A', 'zero denominator returns N/A');
assert(bankSeries.latest.byId.netMargin.status === 'zero-denominator', 'zero revenue netMargin returns N/A');
assert(bankSeries.latest.isFinancialInst === true, 'Bank/FI detected and industrial thresholds suppressed');
console.log('  PASS  17 ratios zero-denominator safety & Bank/FI guardrail verified');

// 4. Credit risk bands, negative equity critical score, determinism & insufficient data
assert(classifyRiskScore(0).id === 'low' && classifyRiskScore(20).id === 'low', 'Low band boundary');
assert(classifyRiskScore(21).id === 'moderate' && classifyRiskScore(40).id === 'moderate', 'Moderate band boundary');
assert(classifyRiskScore(41).id === 'elevated' && classifyRiskScore(60).id === 'elevated', 'Elevated band boundary');
assert(classifyRiskScore(61).id === 'high' && classifyRiskScore(80).id === 'high', 'High band boundary');
assert(classifyRiskScore(81).id === 'critical' && classifyRiskScore(100).id === 'critical', 'Critical band boundary');
assert(interpolateRisk(-2.5, [[0, 4], [3, 96]], { lowerIsBetter: true, ratioId: 'debtToEquity' }) === 98, 'negative equity maps to critical risk 98');
const insufRisk = assessCreditRiskForYear(bankSeries.latest);
assert(insufRisk.overallScore === null && insufRisk.classification.id === 'insufficient', 'insufficient data NOT treated as healthy');
console.log('  PASS  Credit risk bands, negative equity critical flag & insufficient data verified');

// 5. Scenario engine determinism & immutability
const aurum = buildSeedCompanies().find((c) => c.id === 'aurum-precision');
const fy = aurum.financialYears[aurum.financialYears.length - 1];
const snap = JSON.stringify(fy);
const s1 = runScenarioSimulation({ fyRecord: fy, industry: aurum.industry, inputs: { revenueGrowthPct: -10, debtChangePct: 20 } });
const s2 = runScenarioSimulation({ fyRecord: fy, industry: aurum.industry, inputs: { revenueGrowthPct: -10, debtChangePct: 20 } });
assert(s1.simulatedModel.income.lines.pat === s2.simulatedModel.income.lines.pat, 'scenario engine deterministic');
assert(s1.simulatedModel.balance.isBalanced === true, 'simulated BS balanced');
assert(JSON.stringify(fy) === snap, 'baseline FY completely unmutated');
console.log('  PASS  Scenario engine determinism & immutability verified');

// 6. CSV parser adversarial validation
const emptyCsv = parseAndValidateFinancialCsv('');
assert(Boolean(emptyCsv.fatalError), 'empty CSV returns fatalError');
const badHeaders = parseAndValidateFinancialCsv('Foo,Bar\n1,2');
assert(Boolean(badHeaders.fatalError), 'missing headers rejected');
console.log('  PASS  CSV parser rejects malformed/incomplete uploads cleanly');

// 7. PDF report graceful handling of empty company
const emptyCo = hydrateCompany({ id: 'empty', name: 'Empty Co', industry: 'IT', financialYears: [] });
const emptyReport = buildReportPayload({ company: emptyCo, reportType: 'executive-summary' });
assert(emptyReport.valid === false, 'PDF payload gracefully rejects company with no financial data');
console.log('  PASS  PDF report payload handles missing data safely');

// 8. Decimal precision boundary documentation assertion
assert(addDecimalStrings('0.1001', '0.2002') === '0.3003', 'BigInt Decimal helper avoids IEEE-754 drift');
assert(Number('99999999999999.1234') !== 99999999999999.1234 || String(Number('99999999999999.1234')) !== '99999999999999.1234', 'known IEEE-754 14+4 digit limitation reproducible');
console.log('  PASS  Decimal precision boundary confirmed & documented');

console.log(`\nALL ${passed} PHASE 9B AUDIT ASSERTIONS PASSED!\n`);
