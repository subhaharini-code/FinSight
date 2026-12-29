// FinSight Phase 7 — Financial Reports & PDF Generation Verification Suite
// Run with: node phase7_tests.mjs

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

import * as repo from './src/services/companyRepository.js';
import { hydrateCompany } from './src/services/financialHydrator.js';
import {
  REPORT_TYPES,
  buildReportFilename,
  buildReportPayload,
} from './src/utils/reports/reportDataBuilder.js';
import { generateReportPdfDocument } from './src/utils/reports/pdfGenerator.js';
import { createSavedScenario } from './src/services/scenarioRepository.js';
import { SCENARIO_PRESETS } from './src/utils/scenarioEngine.js';

let passed = 0;
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  passed += 1;
};

const rawCompanies = repo.loadCompanies();
const hydrated = rawCompanies.map(hydrateCompany);
const aurum = hydrated[0];

// 1. All 5 report types defined
assert(REPORT_TYPES.length === 5, 'All 5 report types defined');

// 2. Meaningful filename check
const fn = buildReportFilename(aurum, 'FY 2025–26', 'credit-risk');
assert(fn === 'FinSight_AurumPrecision_FY2025-26_RiskReport.pdf', `Filename format exact (got ${fn})`);

// 3. Add a custom saved scenario to verify inclusion inside Scenario Comparison report
const { list: savedScenarios } = createSavedScenario({
  companyId: aurum.id,
  year: 'FY 2025–26',
  name: 'Rate Hike Stress',
  inputs: { ...SCENARIO_PRESETS.pessimistic.inputs, financeCostShiftPct: 35 },
});

// 4. Test ALL 5 report types: data extraction, consistency, and REAL multi-page PDF binary output!
REPORT_TYPES.forEach((rt) => {
  const payload = buildReportPayload({
    company: aurum,
    year: 'FY 2025–26',
    reportType: rt.id,
    savedScenarios,
  });

  assert(payload.valid === true, `${rt.id} payload is valid`);
  assert(payload.header.isIllustrative === true, `${rt.id} clearly labels illustrative sample data`);
  assert(payload.header.companyName === aurum.name, `${rt.id} company name matches`);
  assert(payload.header.fiscalYear === 'FY 2025–26', `${rt.id} fiscal year matches`);

  // Cross-engine consistency checks
  if (rt.id === 'executive-summary') {
    assert(payload.activeModel.summary.revenue === 248.6, 'Executive summary matches exact Revenue 248.6');
    assert(payload.findings.length >= 4, 'Executive summary has key findings');
  }
  if (rt.id === 'ratio-analysis') {
    assert(payload.ratioBundle.ratios.length === 17, 'Ratio report includes all 17 ratios');
  }
  if (rt.id === 'credit-risk') {
    assert(
      payload.riskAssessment.overallScore === aurum.creditRiskEngine.latest.overallScore,
      'Risk report score matches live Phase 5 engine'
    );
    assert(payload.riskAssessment.categories.length === 5, 'Risk report includes all 5 categories');
  }
  if (rt.id === 'scenario-comparison') {
    assert(payload.scenarios.length === 4, 'Scenario report includes Base + Optimistic + Pessimistic + Custom');
    payload.scenarios.forEach((s) => {
      assert(s.result.simulatedModel.balance.isBalanced === true, `${s.label} BS balanced in report`);
    });
  }

  // Generate actual jsPDF binary and verify valid %PDF header + multi-page layout!
  const { doc, filename, pageCount } = generateReportPdfDocument(payload);
  assert(filename.endsWith('.pdf'), `${rt.id} filename ends with .pdf`);
  assert(pageCount >= 2, `${rt.id} generates multi-page PDF (got ${pageCount} pages)`);

  const bytes = new Uint8Array(doc.output('arraybuffer'));
  const signature = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
  assert(signature === '%PDF-', `${rt.id} binary starts with %PDF- magic header`);
  assert(bytes.length > 5000, `${rt.id} PDF byte size healthy (${bytes.length} bytes)`);
});

// 5. Missing-data company gracefully rejected with clean validation error (no crash)
const emptyCo = hydrateCompany(
  repo.createCompanyRecord({
    name: 'Empty Test Co',
    industry: 'Information Technology',
    location: 'Pune',
    incorporationYear: 2022,
  })
);
const emptyPayload = buildReportPayload({ company: emptyCo, reportType: 'executive-summary' });
assert(emptyPayload.valid === false && emptyPayload.error.includes('no financial year'), 'Empty company returns clean error');

// 6. Legacy Phase 2 partial record distinguishes Missing vs 0 cleanly in PDF generation
const partialRaw = repo.createCompanyRecord({ name: 'Partial Co', industry: 'Manufacturing', location: 'Pune', incorporationYear: 2019 });
const withP2 = repo.upsertFinancialYearRecord([partialRaw], partialRaw.id, {
  year: 'FY 2025–26',
  revenue: 100, cogs: 40, operatingExpenses: 20, ebitda: 40,
  depreciation: 5, interestExpense: 3, taxExpense: 7,
  totalAssets: 120, totalLiabilities: 50, shareholdersEquity: 70,
  currentAssets: 40, currentLiabilities: 20, totalDebt: 30, cashAndEquivalents: 12,
});
const p2Payload = buildReportPayload({
  company: hydrateCompany(withP2[0]),
  year: 'FY 2025–26',
  reportType: 'financial-statements',
});
assert(p2Payload.valid === true, 'Partial record builds statements report cleanly');
assert(p2Payload.activeModel.income.lines.otherOperatingIncome === null, 'Missing value stays null in report payload');
const partialPdf = generateReportPdfDocument(p2Payload);
assert(partialPdf.pageCount >= 3, 'Partial Financial Statements PDF renders all sections cleanly');

console.log(`ALL ${passed} PHASE 7 REPORT & PDF GENERATION ASSERTIONS PASSED!`);
