// Derives dashboard read-models (KPIs, charts, ratios, credit score, statements, risk vectors)
// from a company record and its financialYears array.
// Seeded illustrative companies retain their exact Phase 1 rich curves/scores until modified.

import {
  computeNetProfitFromRecord,
  makeShortName,
  makeTicker,
  round,
  safeNum,
  sortFinancialYears,
} from '../utils/financialMetrics.js';
import { buildThreeStatementModel } from '../utils/threeStatements.js';
import { computeCompanyRatioSeries } from '../utils/financialRatios.js';
import { assessCompanyCreditRiskSeries } from '../utils/creditRiskEngine.js';

function pctDelta(curr, prev) {
  if (!Number.isFinite(prev) || prev === 0) return 'N/A';
  const diff = ((curr - prev) / Math.abs(prev)) * 100;
  return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`;
}

function buildMonthlyPointsFromAnnual(latestRev, latestProfit) {
  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const weights = [0.073, 0.076, 0.079, 0.081, 0.083, 0.086, 0.084, 0.085, 0.088, 0.086, 0.088, 0.091];
  return months.map((period, idx) => {
    const rev = round(latestRev * weights[idx], 1);
    const prof = round(latestProfit * weights[idx], 1);
    const margin = rev > 0 ? round((prof / rev) * 100, 1) : 0;
    return { period, revenue: rev, profit: prof, margin };
  });
}

function computeHealthScore({ currentRatio, debtToEquity, netMargin, interestCoverage, ebitdaMargin }) {
  let score = 50;

  if (currentRatio >= 1.8) score += 14;
  else if (currentRatio >= 1.4) score += 9;
  else if (currentRatio >= 1.1) score += 3;
  else score -= 8;

  if (debtToEquity <= 0.5) score += 14;
  else if (debtToEquity <= 0.85) score += 10;
  else if (debtToEquity <= 1.3) score += 3;
  else score -= 8;

  if (netMargin >= 15) score += 12;
  else if (netMargin >= 10) score += 8;
  else if (netMargin >= 5) score += 4;
  else score -= 6;

  if (interestCoverage >= 6) score += 8;
  else if (interestCoverage >= 3.5) score += 5;
  else if (interestCoverage >= 2) score += 1;
  else score -= 6;

  if (ebitdaMargin >= 20) score += 5;
  else if (ebitdaMargin >= 14) score += 2;

  return Math.max(28, Math.min(97, Math.round(score)));
}

function scoreToRating(score) {
  if (score >= 90) return { rating: 'AA', tier: 'Minimal Credit Risk', outlook: 'Stable', pd: '0.32%' };
  if (score >= 82) return { rating: 'AA-', tier: 'Low Credit Risk', outlook: 'Stable', pd: '0.68%' };
  if (score >= 74) return { rating: 'A+', tier: 'Low–Moderate Risk', outlook: 'Positive', pd: '1.14%' };
  if (score >= 65) return { rating: 'BBB+', tier: 'Moderate Credit Risk', outlook: 'Watch', pd: '2.18%' };
  if (score >= 54) return { rating: 'BBB-', tier: 'Elevated Watch', outlook: 'Watch', pd: '3.85%' };
  return { rating: 'BB', tier: 'High Credit Risk', outlook: 'Negative', pd: '6.40%' };
}

function buildStatementsFromYears(sortedYears) {
  if (sortedYears.length === 0) {
    return { columns: [], income: [], balance: [], cashflow: [] };
  }

  const columns = sortedYears.map((y) => y.year);
  const last = sortedYears[sortedYears.length - 1];
  const prev = sortedYears.length >= 2 ? sortedYears[sortedYears.length - 2] : null;

  const makeRow = (label, accessor, highlight = false) => {
    const values = sortedYears.map((fy) => round(accessor(fy), 1));
    const change = prev ? pctDelta(accessor(last), accessor(prev)) : '—';
    return {
      item: label,
      values,
      change,
      highlight,
    };
  };

  return {
    columns,
    income: [
      makeRow('Revenue from Operations', (fy) => safeNum(fy.revenue)),
      makeRow('Cost of Goods Sold', (fy) => safeNum(fy.cogs)),
      makeRow('Operating Expenses', (fy) => safeNum(fy.operatingExpenses)),
      makeRow('EBITDA', (fy) => safeNum(fy.ebitda), true),
      makeRow('Depreciation & Amortisation', (fy) => safeNum(fy.depreciation)),
      makeRow('Interest Expense', (fy) => safeNum(fy.interestExpense)),
      makeRow('Tax Expense', (fy) => safeNum(fy.taxExpense)),
      makeRow('Net Profit (PAT)', (fy) => computeNetProfitFromRecord(fy), true),
    ],
    balance: [
      makeRow('Total Assets', (fy) => safeNum(fy.totalAssets), true),
      makeRow('Current Assets', (fy) => safeNum(fy.currentAssets)),
      makeRow('Cash & Cash Equivalents', (fy) => safeNum(fy.cashAndEquivalents)),
      makeRow('Total Liabilities', (fy) => safeNum(fy.totalLiabilities)),
      makeRow('Current Liabilities', (fy) => safeNum(fy.currentLiabilities)),
      makeRow('Total Debt', (fy) => safeNum(fy.totalDebt)),
      makeRow("Shareholders' Equity", (fy) => safeNum(fy.shareholdersEquity), true),
    ],
    cashflow: [
      makeRow('Cash Proxy (PAT + D&A)', (fy) => computeNetProfitFromRecord(fy) + safeNum(fy.depreciation), true),
      makeRow('Ending Cash Balance', (fy) => safeNum(fy.cashAndEquivalents), true),
    ],
  };
}

export function hydrateCompany(rawCompany) {
  const sortedYears = sortFinancialYears(rawCompany.financialYears || []);
  const threeStatementModels = sortedYears.map(buildThreeStatementModel);
  const latestThreeStatement = threeStatementModels[threeStatementModels.length - 1] || null;
  const sector = rawCompany.industry || rawCompany.sector || 'Unclassified';
  const ratioEngine = computeCompanyRatioSeries(threeStatementModels, { industry: sector });
  const creditRiskEngine = assessCompanyCreditRiskSeries(ratioEngine);
  const latest = sortedYears[sortedYears.length - 1] || null;
  const previous = sortedYears.length >= 2 ? sortedYears[sortedYears.length - 2] : null;
  const headquarters = rawCompany.location || rawCompany.headquarters || 'India';
  const shortName = rawCompany.shortName || makeShortName(rawCompany.name);
  const ticker = rawCompany.ticker || makeTicker(rawCompany.name);

  // Empty-financials graceful shell for newly created companies with 0 FY records
  if (!latest) {
    return {
      ...rawCompany,
      sector,
      industry: sector,
      location: headquarters,
      headquarters,
      shortName,
      ticker,
      financialYears: [],
      hasFinancials: false,
      fiscalYear: 'No FY Added',
      analyst: rawCompany.analyst || 'Unassigned',
      creditRating: 'NR',
      outlook: 'Pending',
      healthScore: 0,
      riskTier: 'Awaiting Financial Data',
      pdEstimate: '—',
      altmanZ: 0,
      kpis: {
        revenue: { value: 0, prefix: '₹', suffix: ' Cr', decimals: 1, delta: '—', positive: true, subtitle: 'Add FY data', sparkline: [0, 0, 0, 0] },
        netProfit: { value: 0, prefix: '₹', suffix: ' Cr', decimals: 1, delta: '—', positive: true, subtitle: 'Add FY data', sparkline: [0, 0, 0, 0] },
        currentRatio: { value: 0, prefix: '', suffix: 'x', decimals: 2, delta: '—', positive: true, subtitle: 'Add FY data', sparkline: [0, 0, 0, 0] },
        debtToEquity: { value: 0, prefix: '', suffix: 'x', decimals: 2, delta: '—', positive: true, subtitle: 'Add FY data', sparkline: [0, 0, 0, 0] },
      },
      chartSeries: { '12M': [], '6M': [], '4Q': [] },
      healthBreakdown: [],
      ratios: { liquidity: [], solvency: [], profitability: [], efficiency: [] },
      statements: { columns: [], income: [], balance: [], cashflow: [] },
      threeStatements: [],
      latestThreeStatement: null,
      ratioEngine,
      creditRiskEngine,
      statementSummary: {
        revenue: null,
        ebitda: null,
        ebit: null,
        netProfit: null,
        totalAssets: null,
        totalDebt: null,
        operatingCashFlow: null,
      },
      riskFactors: [],
    };
  }

  const statementSummary = latestThreeStatement
    ? {
        revenue: latestThreeStatement.summary.revenue,
        ebitda: latestThreeStatement.summary.ebitda,
        ebit: latestThreeStatement.summary.ebit,
        netProfit: latestThreeStatement.summary.netProfit ?? computeNetProfitFromRecord(latest),
        totalAssets: latestThreeStatement.summary.totalAssets,
        totalDebt: latestThreeStatement.summary.totalDebt,
        operatingCashFlow: latestThreeStatement.summary.operatingCashFlow,
      }
    : null;

  // If this is an unmodified illustrative seed company, preserve its exact rich Phase 1 snapshot
  if (rawCompany.useSeedSnapshot && rawCompany.seedSnapshot) {
    return {
      ...rawCompany,
      ...rawCompany.seedSnapshot,
      id: rawCompany.id,
      name: rawCompany.name,
      shortName,
      ticker,
      industry: sector,
      sector,
      description: rawCompany.description,
      location: headquarters,
      headquarters,
      incorporationYear: rawCompany.incorporationYear,
      website: rawCompany.website,
      isIllustrative: Boolean(rawCompany.isIllustrative),
      financialYears: sortedYears,
      hasFinancials: true,
      statements: buildStatementsFromYears(sortedYears),
      threeStatements: threeStatementModels,
      latestThreeStatement,
      ratioEngine,
      creditRiskEngine,
      statementSummary,
    };
  }

  // Dynamically derive ALL dashboard metrics from stored financialYears!
  const revenue = safeNum(latest.revenue);
  const netProfit = computeNetProfitFromRecord(latest);
  const ebitda = safeNum(latest.ebitda);
  const depreciation = safeNum(latest.depreciation);
  const interest = safeNum(latest.interestExpense);
  const ebit = ebitda - depreciation;
  const currentAssets = safeNum(latest.currentAssets);
  const currentLiabilities = Math.max(0.01, safeNum(latest.currentLiabilities));
  const totalAssets = Math.max(0.01, safeNum(latest.totalAssets));
  const totalDebt = safeNum(latest.totalDebt);
  const equity = safeNum(latest.shareholdersEquity);
  const cash = safeNum(latest.cashAndEquivalents);

  const currentRatio = round(currentAssets / currentLiabilities, 2);
  const cashRatio = round(cash / currentLiabilities, 2);
  const debtToEquity = equity > 0 ? round(totalDebt / equity, 2) : 0;
  const ebitdaMargin = revenue > 0 ? round((ebitda / revenue) * 100, 1) : 0;
  const netMargin = revenue > 0 ? round((netProfit / revenue) * 100, 1) : 0;
  const roe = equity > 0 ? round((netProfit / equity) * 100, 1) : 0;
  const interestCoverage = interest > 0 ? round(ebit / interest, 2) : 0;
  const debtToEbitda = ebitda > 0 ? round(totalDebt / ebitda, 2) : 0;
  const assetTurnover = round(revenue / totalAssets, 2);

  // Previous FY comparisons for deltas
  const prevRev = previous ? safeNum(previous.revenue) : null;
  const prevNet = previous ? computeNetProfitFromRecord(previous) : null;
  const prevCR = previous
    ? safeNum(previous.currentAssets) / Math.max(0.01, safeNum(previous.currentLiabilities))
    : null;
  const prevDE = previous && safeNum(previous.shareholdersEquity) > 0
    ? safeNum(previous.totalDebt) / safeNum(previous.shareholdersEquity)
    : null;

  const sparkBase = (val, prevVal) => {
    if (sortedYears.length >= 2) {
      return sortedYears.map((fy) => {
        if (val === revenue) return safeNum(fy.revenue);
        if (val === netProfit) return computeNetProfitFromRecord(fy);
        if (val === currentRatio) return round(safeNum(fy.currentAssets) / Math.max(0.01, safeNum(fy.currentLiabilities)), 2);
        return safeNum(fy.shareholdersEquity) > 0 ? round(safeNum(fy.totalDebt) / safeNum(fy.shareholdersEquity), 2) : 0;
      });
    }
    const start = prevVal ?? val * 0.88;
    return [start, start * 0.96 + val * 0.04, start * 0.5 + val * 0.5, val];
  };

  const healthScore = computeHealthScore({
    currentRatio,
    debtToEquity,
    netMargin,
    interestCoverage,
    ebitdaMargin,
  });
  const ratingMeta = scoreToRating(healthScore);
  const workingCap = currentAssets - currentLiabilities;
  const altmanZ = round(
    1.2 * (workingCap / totalAssets) +
      1.4 * (netProfit / totalAssets) +
      3.3 * (ebit / totalAssets) +
      0.6 * (Math.max(0, equity) / Math.max(0.01, safeNum(latest.totalLiabilities))) +
      1.0 * (revenue / totalAssets),
    2
  );

  const monthly12 = buildMonthlyPointsFromAnnual(revenue, netProfit);
  const quarters4 = sortedYears.length >= 2
    ? sortedYears.map((fy) => {
        const r = safeNum(fy.revenue);
        const p = computeNetProfitFromRecord(fy);
        return {
          period: fy.year,
          revenue: round(r, 1),
          profit: round(p, 1),
          margin: r > 0 ? round((p / r) * 100, 1) : 0,
        };
      })
    : [1, 2, 3, 4].map((q) => ({
        period: `Q${q} ${latest.year.replace(/^FY\s*/i, '')}`,
        revenue: round(revenue * (0.23 + q * 0.013), 1),
        profit: round(netProfit * (0.23 + q * 0.013), 1),
        margin: netMargin,
      }));

  const statusFor = (ok, watch) => (ok ? 'Strong' : watch ? 'Healthy' : 'Watch');

  return {
    ...rawCompany,
    sector,
    industry: sector,
    location: headquarters,
    headquarters,
    shortName,
    ticker,
    financialYears: sortedYears,
    hasFinancials: true,
    fiscalYear: latest.year,
    analyst: rawCompany.analyst || 'Analyst Workspace',
    creditRating: ratingMeta.rating,
    outlook: ratingMeta.outlook,
    healthScore,
    riskTier: ratingMeta.tier,
    pdEstimate: ratingMeta.pd,
    altmanZ,
    kpis: {
      revenue: {
        value: round(revenue, 1),
        prefix: '₹',
        suffix: ' Cr',
        decimals: 1,
        delta: prevRev !== null ? pctDelta(revenue, prevRev) : latest.year,
        positive: prevRev === null ? true : revenue >= prevRev,
        subtitle: prevRev !== null ? `vs ₹${round(prevRev, 1)} Cr prev FY` : `Annual FY (${latest.year})`,
        sparkline: sparkBase(revenue, prevRev),
      },
      netProfit: {
        value: round(netProfit, 1),
        prefix: '₹',
        suffix: ' Cr',
        decimals: 1,
        delta: prevNet !== null ? pctDelta(netProfit, prevNet) : `${netMargin}% Margin`,
        positive: prevNet === null ? netProfit >= 0 : netProfit >= prevNet,
        subtitle: `${netMargin}% Net Margin`,
        sparkline: sparkBase(netProfit, prevNet),
      },
      currentRatio: {
        value: currentRatio,
        prefix: '',
        suffix: 'x',
        decimals: 2,
        delta: prevCR !== null ? `${currentRatio - prevCR >= 0 ? '+' : ''}${(currentRatio - prevCR).toFixed(2)}x` : 'Latest FY',
        positive: currentRatio >= 1.35,
        subtitle: currentRatio >= 1.5 ? 'Target ≥ 1.50x' : 'Monitor Liquidity',
        sparkline: sparkBase(currentRatio, prevCR),
      },
      debtToEquity: {
        value: debtToEquity,
        prefix: '',
        suffix: 'x',
        decimals: 2,
        delta: prevDE !== null ? `${debtToEquity - prevDE >= 0 ? '+' : ''}${(debtToEquity - prevDE).toFixed(2)}x` : 'Latest FY',
        positive: debtToEquity <= 1.0,
        subtitle: debtToEquity <= 0.75 ? 'Conservative Leverage' : debtToEquity <= 1.25 ? 'Moderate Leverage' : 'Elevated Leverage',
        sparkline: sparkBase(debtToEquity, prevDE),
      },
    },
    chartSeries: {
      '12M': monthly12,
      '6M': monthly12.slice(6),
      '4Q': quarters4,
    },
    healthBreakdown: [
      {
        label: 'Liquidity Cushion',
        score: Math.min(98, Math.max(25, Math.round(currentRatio * 46))),
        value: `${currentRatio.toFixed(2)}x CR`,
        status: statusFor(currentRatio >= 1.7, currentRatio >= 1.3),
        note: `Cash ratio ${cashRatio.toFixed(2)}x`,
      },
      {
        label: 'Solvency & Leverage',
        score: Math.min(98, Math.max(22, Math.round(100 - debtToEquity * 34))),
        value: `${debtToEquity.toFixed(2)}x D/E`,
        status: statusFor(debtToEquity <= 0.75, debtToEquity <= 1.15),
        note: `Debt/EBITDA ${debtToEbitda.toFixed(2)}x`,
      },
      {
        label: 'Profitability Quality',
        score: Math.min(98, Math.max(24, Math.round(netMargin * 4.8))),
        value: `${netMargin.toFixed(1)}% NPM`,
        status: statusFor(netMargin >= 13, netMargin >= 8),
        note: `EBITDA margin ${ebitdaMargin.toFixed(1)}%`,
      },
      {
        label: 'Interest Coverage',
        score: Math.min(98, Math.max(20, Math.round(interestCoverage * 11.5))),
        value: `${interestCoverage.toFixed(2)}x ICR`,
        status: statusFor(interestCoverage >= 5, interestCoverage >= 2.8),
        note: `ROE ${roe.toFixed(1)}%`,
      },
    ],
    ratios: {
      liquidity: [
        { name: 'Current Ratio', value: `${currentRatio.toFixed(2)}x`, benchmark: '1.52x', status: statusFor(currentRatio >= 1.7, currentRatio >= 1.3), desc: 'Current assets vs current liabilities' },
        { name: 'Cash Ratio', value: `${cashRatio.toFixed(2)}x`, benchmark: '0.40x', status: statusFor(cashRatio >= 0.45, cashRatio >= 0.25), desc: 'Immediate cash coverage of short-term dues' },
        { name: 'Working Capital', value: `₹${round(workingCap, 1)} Cr`, benchmark: 'Positive', status: statusFor(workingCap > 15, workingCap >= 0), desc: 'Net operating liquidity cushion' },
      ],
      solvency: [
        { name: 'Debt-to-Equity', value: `${debtToEquity.toFixed(2)}x`, benchmark: '0.88x', status: statusFor(debtToEquity <= 0.75, debtToEquity <= 1.15), desc: 'Total debt relative to equity' },
        { name: 'Interest Coverage', value: `${interestCoverage.toFixed(2)}x`, benchmark: '4.90x', status: statusFor(interestCoverage >= 5, interestCoverage >= 2.8), desc: 'EBIT divided by interest expense' },
        { name: 'Debt / EBITDA', value: `${debtToEbitda.toFixed(2)}x`, benchmark: '2.45x', status: statusFor(debtToEbitda <= 2.0, debtToEbitda <= 3.2), desc: 'Years of operating profit to repay debt' },
      ],
      profitability: [
        { name: 'EBITDA Margin', value: `${ebitdaMargin.toFixed(1)}%`, benchmark: '18.6%', status: statusFor(ebitdaMargin >= 20, ebitdaMargin >= 13), desc: 'Core operating margin before D&A' },
        { name: 'Net Profit Margin', value: `${netMargin.toFixed(1)}%`, benchmark: '11.4%', status: statusFor(netMargin >= 13, netMargin >= 8), desc: 'Bottom-line conversion from revenue' },
        { name: 'Return on Equity', value: `${roe.toFixed(1)}%`, benchmark: '15.1%', status: statusFor(roe >= 17, roe >= 10), desc: 'Net income generated per unit of equity' },
      ],
      efficiency: [
        { name: 'Asset Turnover', value: `${assetTurnover.toFixed(2)}x`, benchmark: '1.12x', status: statusFor(assetTurnover >= 1.2, assetTurnover >= 0.8), desc: 'Revenue generated per unit of assets' },
        { name: 'Cash % of Assets', value: `${round((cash / totalAssets) * 100, 1)}%`, benchmark: '9.5%', status: statusFor(cash / totalAssets >= 0.1, cash / totalAssets >= 0.05), desc: 'Liquid reserve share on balance sheet' },
        { name: 'Liabilities / Assets', value: `${round((safeNum(latest.totalLiabilities) / totalAssets) * 100, 1)}%`, benchmark: '52.0%', status: statusFor(safeNum(latest.totalLiabilities) / totalAssets <= 0.45, safeNum(latest.totalLiabilities) / totalAssets <= 0.65), desc: 'Balance sheet funding claim ratio' },
      ],
    },
    statements: buildStatementsFromYears(sortedYears),
    threeStatements: threeStatementModels,
    latestThreeStatement,
    ratioEngine,
    creditRiskEngine,
    statementSummary,
    riskFactors: [
      {
        category: 'Credit Leverage Risk',
        score: Math.min(95, Math.max(10, Math.round(debtToEquity * 42))),
        max: 100,
        level: debtToEquity <= 0.75 ? 'Low' : debtToEquity <= 1.25 ? 'Moderate' : 'Elevated',
        driver: `Debt-to-Equity stands at ${debtToEquity.toFixed(2)}x with Debt/EBITDA of ${debtToEbitda.toFixed(2)}x.`,
      },
      {
        category: 'Liquidity Stress Risk',
        score: Math.min(95, Math.max(12, Math.round(92 - currentRatio * 34))),
        max: 100,
        level: currentRatio >= 1.6 ? 'Low' : currentRatio >= 1.2 ? 'Moderate' : 'Elevated',
        driver: `Current ratio is ${currentRatio.toFixed(2)}x with ₹${round(cash, 1)} Cr in cash and equivalents.`,
      },
      {
        category: 'Interest Coverage Risk',
        score: Math.min(95, Math.max(10, Math.round(84 - interestCoverage * 9))),
        max: 100,
        level: interestCoverage >= 5 ? 'Low' : interestCoverage >= 2.5 ? 'Moderate' : 'Elevated',
        driver: `EBIT covers interest charges by ${interestCoverage.toFixed(2)}x in ${latest.year}.`,
      },
      {
        category: 'Margin Compression Risk',
        score: Math.min(95, Math.max(14, Math.round(74 - netMargin * 3.1))),
        max: 100,
        level: netMargin >= 13 ? 'Low' : netMargin >= 8 ? 'Moderate' : 'Elevated',
        driver: `Net profit margin is ${netMargin.toFixed(1)}% (EBITDA margin ${ebitdaMargin.toFixed(1)}%).`,
      },
    ],
  };
}

