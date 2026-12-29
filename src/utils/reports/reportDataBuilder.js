// Pure JS Report Data Extraction Engine — FinSight Phase 7
// Zero React/DOM dependencies. Single source of truth for BOTH in-app A4 Preview and PDF output.
// Reuses Phase 2–6 engines strictly — never hardcodes financial values or silently assumes zero.

import { ACCOUNTING_ASSUMPTIONS, formatCr } from '../threeStatements.js';
import { RATIO_METHODOLOGY_NOTES } from '../financialRatios.js';
import { RISK_DIMENSIONS, RISK_METHODOLOGY_NOTES } from '../creditRiskEngine.js';
import {
  SCENARIO_ASSUMPTION_NOTES,
  SCENARIO_PRESETS,
  runScenarioSimulation,
} from '../scenarioEngine.js';

export const REPORT_TYPES = [
  {
    id: 'executive-summary',
    label: 'Executive Financial Summary',
    shortLabel: 'ExecutiveSummary',
    description: 'Company overview, headline KPIs, performance chart, financial health & key findings.',
    estimatedPages: '2 pages',
  },
  {
    id: 'financial-statements',
    label: 'Three Financial Statements Report',
    shortLabel: 'FinancialStatements',
    description: 'Income Statement, Balance Sheet, Indirect Cash Flow, validations & missing-data disclosures.',
    estimatedPages: '2–3 pages',
  },
  {
    id: 'ratio-analysis',
    label: 'Financial Ratio Analysis Report',
    shortLabel: 'RatioAnalysis',
    description: 'All 17 financial ratios across 5 categories with formulas, YoY deltas & interpretations.',
    estimatedPages: '2–3 pages',
  },
  {
    id: 'credit-risk',
    label: 'Credit Risk Assessment Report',
    shortLabel: 'RiskReport',
    description: 'Composite 0–100 risk score, 5 category contributions, alerts, methodology & disclaimer.',
    estimatedPages: '2–3 pages',
  },
  {
    id: 'scenario-comparison',
    label: 'Scenario Comparison Report',
    shortLabel: 'ScenarioReport',
    description: 'Base vs Optimistic vs Pessimistic vs Custom scenarios with ratio, risk & reconciliation impact.',
    estimatedPages: '2–3 pages',
  },
];

export function sanitizeFilePart(str = '') {
  return String(str || '')
    .replace(/\b(Limited|Ltd\.?|Private|Pvt\.?|Corporation|Corp\.?|Inc\.?)\b/gi, '')
    .replace(/[–—]/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .trim();
}

/**
 * Generates clean descriptive PDF filenames like:
 *   FinSight_AurumPrecision_FY2025-26_RiskReport.pdf
 */
export function buildReportFilename(company, year, reportTypeId) {
  const meta = REPORT_TYPES.find((r) => r.id === reportTypeId) || REPORT_TYPES[0];
  const compSlug = sanitizeFilePart(company?.shortName || company?.name || 'Company') || 'Company';
  const fySlug = sanitizeFilePart(year || company?.fiscalYear || 'LatestFY') || 'LatestFY';
  return `FinSight_${compSlug}_${fySlug}_${meta.shortLabel}.pdf`;
}

export function fmtPdfNum(val, suffix = '', prefix = 'INR ', decimals = 1) {
  if (val === null || val === undefined || Number.isNaN(val)) return 'Missing';
  const abs = Math.abs(Number(val)).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return val < 0 ? `${prefix}(${abs})${suffix}` : `${prefix}${abs}${suffix}`;
}

export function buildReportPayload({
  company,
  year,
  reportType = 'executive-summary',
  savedScenarios = [],
}) {
  const meta = REPORT_TYPES.find((r) => r.id === reportType) || REPORT_TYPES[0];

  if (!company) {
    return {
      valid: false,
      error: 'Please select a company to generate a report.',
      meta,
    };
  }

  const models = company.threeStatements || [];
  const activeModel =
    (year ? models.find((m) => m.year === year) : null) ||
    models[models.length - 1] ||
    null;

  const resolvedYear = activeModel?.year || year || 'No Financial Year';
  const filename = buildReportFilename(company, resolvedYear, meta.id);

  if (!activeModel) {
    return {
      valid: false,
      error: `${company.shortName} has no financial year records yet. Add financial statement data first.`,
      meta,
      filename,
    };
  }

  const activeIdx = models.findIndex((m) => m.year === resolvedYear);
  const rawFy = (company.financialYears || []).find((f) => f.year === resolvedYear) || null;
  const priorRawFy =
    activeIdx > 0
      ? (company.financialYears || []).find((f) => f.year === models[activeIdx - 1].year) || null
      : null;

  const ratioBundle =
    company.ratioEngine?.byYear?.find((b) => b.year === resolvedYear) || null;
  const riskAssessment =
    company.creditRiskEngine?.byYear?.find((b) => b.year === resolvedYear) || null;

  const generatedDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const dataLabel = company.isIllustrative
    ? 'Illustrative Sample Data (Not Audited)'
    : 'User-Entered Management Data (Not Audited)';

  const baseHeader = {
    reportId: meta.id,
    reportTitle: meta.label,
    companyName: company.name,
    shortName: company.shortName,
    ticker: company.ticker || '—',
    industry: company.industry || company.sector || 'Unclassified',
    location: company.location || company.headquarters || '—',
    incorporationYear: company.incorporationYear || '—',
    description: company.description || '',
    fiscalYear: resolvedYear,
    generatedDate,
    dataLabel,
    isIllustrative: Boolean(company.isIllustrative),
    currencyNote: 'INR Crores (Rs. Cr)',
    filename,
  };

  // Multi-year trend points for Executive Summary chart
  const trendSeries = models.map((m) => ({
    year: m.year,
    revenue: m.summary.revenue,
    ebitda: m.summary.ebitda,
    pat: m.summary.netProfit,
  }));

  // Base payload shared across reports
  const payload = {
    valid: true,
    error: null,
    meta,
    header: baseHeader,
    activeModel,
    ratioBundle,
    riskAssessment,
    trendSeries,
  };

  // Key findings tailored cleanly from real metrics
  if (reportType === 'executive-summary') {
    const findings = [];
    const s = activeModel.summary;
    const byId = ratioBundle?.byId || {};

    if (s.revenue !== null && s.netProfit !== null && s.revenue > 0) {
      const npm = ((s.netProfit / s.revenue) * 100).toFixed(1);
      findings.push(
        `Net profitability stands at ${fmtPdfNum(s.netProfit, ' Cr')} on revenue of ${fmtPdfNum(s.revenue, ' Cr')} (${npm}% net margin).`
      );
    }
    if (byId.currentRatio?.status === 'ok') {
      findings.push(
        `Current Ratio is ${byId.currentRatio.formatted} (${byId.currentRatio.healthLabel}): ${byId.currentRatio.interpretation}`
      );
    } else if (byId.currentRatio) {
      findings.push(`Current Ratio unavailable: ${byId.currentRatio.statusMessage}`);
    }
    if (byId.debtToEquity?.status === 'ok') {
      findings.push(
        `Debt-to-Equity ratio is ${byId.debtToEquity.formatted} (${byId.debtToEquity.healthLabel}).`
      );
    }
    if (riskAssessment?.overallScore !== null && riskAssessment?.overallScore !== undefined) {
      findings.push(
        `Composite educational credit risk score is ${riskAssessment.overallScore}/100 (${riskAssessment.classification.label}).`
      );
    } else {
      findings.push('Composite credit risk score shows Insufficient Data due to missing essential inputs.');
    }
    if (activeModel.balance.isBalanced === true) {
      findings.push('Balance Sheet satisfies Assets = Liabilities + Equity within rounding tolerance.');
    } else if (activeModel.balance.isBalanced === false) {
      findings.push(
        `Attention: Balance Sheet shows a variance of INR ${formatCr(Math.abs(activeModel.balance.balanceDiff))} Cr.`
      );
    }

    payload.findings = findings;
  }

  // Three Financial Statements payload
  if (reportType === 'financial-statements') {
    payload.assumptions = ACCOUNTING_ASSUMPTIONS;
  }

  // Ratios payload
  if (reportType === 'ratio-analysis') {
    payload.ratioNotes = RATIO_METHODOLOGY_NOTES;
  }

  // Credit Risk payload
  if (reportType === 'credit-risk') {
    payload.riskDimensions = RISK_DIMENSIONS;
    payload.riskNotes = RISK_METHODOLOGY_NOTES;
    payload.riskHistory = (company.creditRiskEngine?.byYear || []).map((b) => ({
      year: b.year,
      score: b.overallScore,
      classification: b.classification.label,
    }));
  }

  // Scenario Comparison payload
  if (reportType === 'scenario-comparison') {
    const industry = company.industry || company.sector || '';
    const runs = ['base', 'optimistic', 'pessimistic'].map((presetId) => ({
      id: presetId,
      label: SCENARIO_PRESETS[presetId].label,
      result: runScenarioSimulation({
        fyRecord: rawFy,
        priorFyRecord: priorRawFy,
        industry,
        inputs: SCENARIO_PRESETS[presetId].inputs,
      }),
    }));

    // Include up to 2 most recent saved custom scenarios for this company
    const customList = (savedScenarios || [])
      .filter((scn) => scn.companyId === company.id)
      .slice(0, 2);

    customList.forEach((scn) => {
      runs.push({
        id: scn.id,
        label: `Custom: ${scn.name}`,
        result: runScenarioSimulation({
          fyRecord: rawFy,
          priorFyRecord: priorRawFy,
          industry,
          inputs: scn.inputs,
        }),
      });
    });

    payload.scenarios = runs;
    payload.scenarioNotes = SCENARIO_ASSUMPTION_NOTES;
  }

  return payload;
}
