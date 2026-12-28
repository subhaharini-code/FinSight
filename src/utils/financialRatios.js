// Pure JavaScript Financial Ratio Engine for FinSight — Phase 4
// Zero React dependencies. Consumes Phase 3 Three-Statement models (₹ Crores).
//
// Key safety guarantees:
//  - Never coerces missing values (null/undefined/'') to 0.
//  - Zero denominators return null value with status 'zero-denominator' and formatted 'N/A'.
//  - Distinguishes actual zero (0) from missing data (null).
//  - Uses average (opening + closing)/2 balances for ROA, ROE, Asset Turnover,
//    Inventory Turnover, and Receivables Turnover when prior-year closing balance exists;
//    otherwise falls back to closing balance and labels the assumption explicitly.
//  - Quick Ratio = (Current Assets - Inventory) / Current Liabilities (clearly documented).
//  - Receivables Turnover uses Revenue as credit-sales proxy when credit sales are unavailable.
//  - Interpretation thresholds are illustrative general guidelines for non-financial corporates
//    and are NOT applied to banks / financial services institutions.

import { formatCr, round2 } from './threeStatements.js';

export const RATIO_CATEGORIES = [
  { id: 'liquidity', label: 'Liquidity', shortLabel: 'Liquidity', description: 'Short-term obligation coverage and cash buffer' },
  { id: 'profitability', label: 'Profitability', shortLabel: 'Profitability', description: 'Margins and returns on capital deployed' },
  { id: 'leverage', label: 'Leverage', shortLabel: 'Leverage', description: 'Debt burden, funding mix and interest servicing' },
  { id: 'efficiency', label: 'Efficiency', shortLabel: 'Efficiency', description: 'Asset, inventory and receivable turnover speed' },
  { id: 'cashFlow', label: 'Cash Flow', shortLabel: 'Cash Flow', description: 'Operating cash coverage of near-term dues and debt' },
];

export const RATIO_METHODOLOGY_NOTES = [
  'Thresholds shown (Healthy / Moderate / Concerning) are illustrative general corporate guidelines — not universal credit-rating standards.',
  'Industrial corporate thresholds are automatically suppressed for companies classified under Banking, Financial Services, or NBFC sectors.',
  'Quick Ratio uses (Current Assets − Inventory) ÷ Current Liabilities, assuming other current assets are reasonably liquid.',
  'Receivables Turnover uses Revenue as a proxy for credit sales when separate credit-sales disclosures are unavailable.',
  'Flow-to-stock ratios (ROA, ROE, Asset Turnover, Inventory Turnover, Receivables Turnover) use average opening and closing balances when prior-year data exists; otherwise closing balance is used and tagged as a fallback.',
  'Missing inputs are never treated as zero. Zero denominators safely display N/A with an explicit explanation.',
];

export function isFinancialInstitutionIndustry(industry = '') {
  return /\b(bank|banking|financial\s*services|nbfc|insurance|lending|credit\s*institution)\b/i.test(
    String(industry || '')
  );
}

/**
 * Returns { value, basis: 'average' | 'closing-fallback' | 'missing', basisNote, opening, closing }
 */
function resolveBalanceDenominator(closingVal, openingVal) {
  if (closingVal === null || closingVal === undefined || Number.isNaN(closingVal)) {
    return { value: null, basis: 'missing', basisNote: 'Closing balance is missing', opening: openingVal ?? null, closing: null };
  }
  if (openingVal !== null && openingVal !== undefined && Number.isFinite(openingVal)) {
    return {
      value: round2((openingVal + closingVal) / 2),
      basis: 'average',
      basisNote: `Avg balance: (₹${formatCr(openingVal)} + ₹${formatCr(closingVal)}) ÷ 2`,
      opening: openingVal,
      closing: closingVal,
    };
  }
  return {
    value: closingVal,
    basis: 'closing-fallback',
    basisNote: 'Closing balance fallback (prior FY opening balance unavailable)',
    opening: null,
    closing: closingVal,
  };
}

/**
 * Evaluates a single ratio safely without ever coercing missing values to zero.
 */
function buildRatio({
  id,
  name,
  category,
  unit, // 'x' | '%'
  formula,
  formulaShort,
  numerator,
  numeratorLabel,
  denominator,
  denominatorLabel,
  missingInputs = [],
  scale = 1, // 100 for percentages
  decimals = 2,
  higherIsBetter = true,
  basis = 'point-in-time',
  basisNote = '',
  assumption = '',
  description = '',
  evaluateHealth, // (val) => 'healthy' | 'moderate' | 'concerning'
  thresholdLabel = '',
  isFinancialInst = false,
  previousValue = null,
}) {
  const cleanMissing = [...missingInputs];
  let status = 'ok';
  let value = null;
  let statusMessage = '';

  if (cleanMissing.length > 0) {
    status = 'missing';
    statusMessage = `Missing required input(s): ${cleanMissing.join(', ')}.`;
  } else if (
    numerator === null ||
    numerator === undefined ||
    Number.isNaN(numerator) ||
    denominator === null ||
    denominator === undefined ||
    Number.isNaN(denominator)
  ) {
    status = 'missing';
    const inferred = [];
    if (numerator === null || numerator === undefined || Number.isNaN(numerator)) inferred.push(numeratorLabel);
    if (denominator === null || denominator === undefined || Number.isNaN(denominator)) inferred.push(denominatorLabel);
    cleanMissing.push(...inferred);
    statusMessage = `Missing required input(s): ${inferred.join(', ')}.`;
  } else if (denominator === 0) {
    status = 'zero-denominator';
    statusMessage = `Cannot divide by zero (${denominatorLabel} is ₹0.0 Cr).`;
  } else {
    const raw = (numerator / denominator) * scale;
    const factor = Math.pow(10, decimals);
    value = Math.round((raw + Number.EPSILON) * factor) / factor;
  }

  // Formatted display value
  let formatted = 'N/A';
  if (status === 'missing') {
    formatted = 'Missing';
  } else if (status === 'zero-denominator') {
    formatted = 'N/A';
  } else if (value !== null) {
    formatted = `${value.toFixed(decimals)}${unit}`;
  }

  // Health tier classification (NEVER apply industrial thresholds to banks/FIs!)
  let health = 'unavailable';
  let healthLabel = status === 'zero-denominator' ? 'N/A (Zero Denom.)' : 'Data Missing';
  let interpretation = statusMessage;

  if (status === 'ok') {
    if (isFinancialInst) {
      health = 'not-applicable';
      healthLabel = 'FI / Bank — N/A';
      interpretation =
        'Industrial corporate thresholds are not applied to banks or financial institutions. Evaluate using sector-specific metrics (NIM, CET1, GNPA, LCR).';
    } else if (typeof evaluateHealth === 'function') {
      const res = evaluateHealth(value);
      health = res.tier; // 'healthy' | 'moderate' | 'concerning'
      healthLabel =
        health === 'healthy' ? 'Healthy' : health === 'moderate' ? 'Moderate' : 'Concerning';
      interpretation = res.text;
    }
  }

  // YoY Comparison
  let yoyDelta = null;
  let yoyFormatted = '—';
  let yoyDirection = 'none';
  let yoyFavorable = null;

  if (status === 'ok' && previousValue !== null && previousValue !== undefined && Number.isFinite(previousValue)) {
    const factor = Math.pow(10, decimals);
    yoyDelta = Math.round(((value - previousValue) + Number.EPSILON) * factor) / factor;
    const deltaUnit = unit === '%' ? ' pp' : unit;
    if (Math.abs(yoyDelta) < Math.pow(10, -decimals) / 2) {
      yoyDirection = 'flat';
      yoyFormatted = `0.${'0'.repeat(Math.max(1, decimals))}${deltaUnit}`;
      yoyFavorable = true;
    } else {
      yoyDirection = yoyDelta > 0 ? 'up' : 'down';
      yoyFormatted = `${yoyDelta > 0 ? '+' : ''}${yoyDelta.toFixed(decimals)}${deltaUnit}`;
      yoyFavorable = higherIsBetter ? yoyDelta > 0 : yoyDelta < 0;
    }
  }

  return {
    id,
    name,
    category,
    unit,
    decimals,
    value,
    formatted,
    status, // 'ok' | 'missing' | 'zero-denominator'
    statusMessage,
    missingInputs: cleanMissing,
    formula,
    formulaShort,
    numerator: numerator ?? null,
    numeratorLabel,
    denominator: denominator ?? null,
    denominatorLabel,
    higherIsBetter,
    basis, // 'point-in-time' | 'average' | 'closing-fallback' | 'missing'
    basisNote,
    assumption,
    description,
    thresholdLabel: isFinancialInst ? 'Bank/FI — industrial guidelines N/A' : thresholdLabel,
    health, // 'healthy' | 'moderate' | 'concerning' | 'not-applicable' | 'unavailable'
    healthLabel,
    interpretation,
    previousValue,
    yoyDelta,
    yoyFormatted,
    yoyDirection,
    yoyFavorable,
  };
}

/**
 * Computes all 17 financial ratios for a single financial year Three-Statement model,
 * optionally using the prior year's closing balances for averages and YoY comparison.
 */
export function computeRatiosForYear(currentModel, prevModel = null, prevRatiosById = null, options = {}) {
  const isFinancialInst = isFinancialInstitutionIndustry(options.industry);
  const inc = currentModel?.income?.lines || {};
  const bal = currentModel?.balance?.lines || {};
  const balLeg = currentModel?.balance?.legacySummary || {};
  const cf = currentModel?.cashFlow?.lines || {};

  const pBal = prevModel?.balance?.lines || {};
  const pBalLeg = prevModel?.balance?.legacySummary || {};

  // Strictly read values (never silently coerce missing to zero)
  const revenue = inc.revenue ?? null;
  const cogs = inc.cogs ?? null;
  const grossProfit = inc.grossProfit ?? null;
  const ebitda = inc.ebitda ?? currentModel?.income?.fallbackEbitda ?? null;
  const ebit = inc.ebit ?? null;
  const pat = inc.pat ?? null;
  const financeCosts = inc.financeCosts ?? null;

  const cash = bal.cashAndEquivalents ?? null;
  const inventory = bal.inventory ?? null;
  const receivables = bal.accountsReceivable ?? null;
  const currentAssets = bal.totalCurrentAssets ?? balLeg.totalCurrentAssets ?? null;
  const currentLiabilities = bal.totalCurrentLiabilities ?? balLeg.totalCurrentLiabilities ?? null;
  const totalAssets = bal.totalAssets ?? balLeg.totalAssets ?? null;
  const totalLiabilities = bal.totalLiabilities ?? balLeg.totalLiabilities ?? null;
  const equity = bal.totalEquity ?? balLeg.totalEquity ?? null;
  const totalDebt = bal.totalDebt ?? balLeg.totalDebt ?? null;
  const ocf = cf.ocf ?? null;

  // Prior year closing balances (used as opening balance for averages)
  const openAssets = pBal.totalAssets ?? pBalLeg.totalAssets ?? null;
  const openEquity = pBal.totalEquity ?? pBalLeg.totalEquity ?? null;
  const openInventory = pBal.inventory ?? null;
  const openReceivables = pBal.accountsReceivable ?? null;

  const avgAssets = resolveBalanceDenominator(totalAssets, openAssets);
  const avgEquity = resolveBalanceDenominator(equity, openEquity);
  const avgInventory = resolveBalanceDenominator(inventory, openInventory);
  const avgReceivables = resolveBalanceDenominator(receivables, openReceivables);

  // Quick Assets = Current Assets - Inventory (strictly null if either is missing)
  const quickMissing = [];
  if (currentAssets === null) quickMissing.push('Current Assets');
  if (inventory === null) quickMissing.push('Inventory');
  const quickAssets = quickMissing.length === 0 ? round2(currentAssets - inventory) : null;

  const prevVal = (id) => prevRatiosById?.[id]?.value ?? null;

  const ratios = [
    // ---------- LIQUIDITY ----------
    buildRatio({
      id: 'currentRatio',
      name: 'Current Ratio',
      category: 'liquidity',
      unit: 'x',
      formula: 'Current Assets ÷ Current Liabilities',
      formulaShort: 'CA / CL',
      numerator: currentAssets,
      numeratorLabel: 'Current Assets',
      denominator: currentLiabilities,
      denominatorLabel: 'Current Liabilities',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 1.50x · Moderate 1.10–1.49x · Concerning < 1.10x',
      description: 'Measures ability to cover obligations due within 12 months using current assets.',
      isFinancialInst,
      previousValue: prevVal('currentRatio'),
      evaluateHealth: (v) =>
        v >= 1.5
          ? { tier: 'healthy', text: 'Comfortable short-term liquidity cushion covering near-term liabilities.' }
          : v >= 1.1
          ? { tier: 'moderate', text: 'Adequate short-term coverage; monitor working capital timing closely.' }
          : { tier: 'concerning', text: 'Tight liquidity buffer; near-term liabilities may strain current assets.' },
    }),
    buildRatio({
      id: 'quickRatio',
      name: 'Quick Ratio',
      category: 'liquidity',
      unit: 'x',
      formula: '(Current Assets − Inventory) ÷ Current Liabilities',
      formulaShort: '(CA − Inv) / CL',
      numerator: quickAssets,
      numeratorLabel: 'Current Assets − Inventory',
      denominator: currentLiabilities,
      denominatorLabel: 'Current Liabilities',
      missingInputs: quickMissing,
      assumption: 'Computed as (Current Assets − Inventory) ÷ Current Liabilities, assuming other current assets are liquid.',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 1.00x · Moderate 0.75–0.99x · Concerning < 0.75x',
      description: 'Acid-test liquidity ratio excluding less-liquid inventory holdings.',
      isFinancialInst,
      previousValue: prevVal('quickRatio'),
      evaluateHealth: (v) =>
        v >= 1.0
          ? { tier: 'healthy', text: 'Liquid assets cover short-term liabilities without relying on inventory liquidation.' }
          : v >= 0.75
          ? { tier: 'moderate', text: 'Partial quick coverage; moderate dependence on timely inventory conversion.' }
          : { tier: 'concerning', text: 'Low acid-test coverage; elevated sensitivity to delayed receivables or sales.' },
    }),
    buildRatio({
      id: 'cashRatio',
      name: 'Cash Ratio',
      category: 'liquidity',
      unit: 'x',
      formula: 'Cash & Cash Equivalents ÷ Current Liabilities',
      formulaShort: 'Cash / CL',
      numerator: cash,
      numeratorLabel: 'Cash & Cash Equivalents',
      denominator: currentLiabilities,
      denominatorLabel: 'Current Liabilities',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 0.40x · Moderate 0.20–0.39x · Concerning < 0.20x',
      description: 'Strictest liquidity gauge comparing immediate cash against current liabilities.',
      isFinancialInst,
      previousValue: prevVal('cashRatio'),
      evaluateHealth: (v) =>
        v >= 0.4
          ? { tier: 'healthy', text: 'Strong immediate cash reserve relative to short-term commitments.' }
          : v >= 0.2
          ? { tier: 'moderate', text: 'Moderate cash reserve; typical for firms with active revolving facilities.' }
          : { tier: 'concerning', text: 'Thin immediate cash buffer; high reliance on collections or credit lines.' },
    }),

    // ---------- PROFITABILITY ----------
    buildRatio({
      id: 'grossMargin',
      name: 'Gross Profit Margin',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: '(Gross Profit ÷ Revenue) × 100',
      formulaShort: 'GP / Rev',
      numerator: grossProfit,
      numeratorLabel: 'Gross Profit',
      denominator: revenue,
      denominatorLabel: 'Revenue',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 40% · Moderate 25–39.9% · Concerning < 25%',
      description: 'Percentage of revenue retained after direct production or material costs.',
      isFinancialInst,
      previousValue: prevVal('grossMargin'),
      evaluateHealth: (v) =>
        v >= 40
          ? { tier: 'healthy', text: 'Strong pricing power and healthy direct-cost efficiency.' }
          : v >= 25
          ? { tier: 'moderate', text: 'Reasonable gross spread; sensitive to input-cost fluctuations.' }
          : { tier: 'concerning', text: 'Narrow gross margin leaving limited buffer for operating overheads.' },
    }),
    buildRatio({
      id: 'ebitdaMargin',
      name: 'EBITDA Margin',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: '(EBITDA ÷ Revenue) × 100',
      formulaShort: 'EBITDA / Rev',
      numerator: ebitda,
      numeratorLabel: 'EBITDA',
      denominator: revenue,
      denominatorLabel: 'Revenue',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 18% · Moderate 10–17.9% · Concerning < 10%',
      description: 'Core operating profitability before depreciation, amortization, interest, and tax.',
      isFinancialInst,
      previousValue: prevVal('ebitdaMargin'),
      evaluateHealth: (v) =>
        v >= 18
          ? { tier: 'healthy', text: 'Robust core operating cash profitability before capital charges.' }
          : v >= 10
          ? { tier: 'moderate', text: 'Solid operating margin with room for scale efficiencies.' }
          : { tier: 'concerning', text: 'Compressed operating margin limiting debt-servicing capacity.' },
    }),
    buildRatio({
      id: 'ebitMargin',
      name: 'EBIT Margin',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: '(EBIT ÷ Revenue) × 100',
      formulaShort: 'EBIT / Rev',
      numerator: ebit,
      numeratorLabel: 'EBIT',
      denominator: revenue,
      denominatorLabel: 'Revenue',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 14% · Moderate 7–13.9% · Concerning < 7%',
      description: 'Operating profit earned per ₹100 of revenue after depreciation & amortization.',
      isFinancialInst,
      previousValue: prevVal('ebitMargin'),
      evaluateHealth: (v) =>
        v >= 14
          ? { tier: 'healthy', text: 'Healthy post-D&A operating earnings supporting capital intensity.' }
          : v >= 7
          ? { tier: 'moderate', text: 'Acceptable operating return; watch asset depreciation drag.' }
          : { tier: 'concerning', text: 'Thin operating margin vulnerable to financing or revenue shocks.' },
    }),
    buildRatio({
      id: 'netMargin',
      name: 'Net Profit Margin',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: '(Net Profit After Tax ÷ Revenue) × 100',
      formulaShort: 'PAT / Rev',
      numerator: pat,
      numeratorLabel: 'Net Profit (PAT)',
      denominator: revenue,
      denominatorLabel: 'Revenue',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 12% · Moderate 5–11.9% · Concerning < 5%',
      description: 'Bottom-line profit retained from each ₹100 of revenue after all expenses and tax.',
      isFinancialInst,
      previousValue: prevVal('netMargin'),
      evaluateHealth: (v) =>
        v >= 12
          ? { tier: 'healthy', text: 'Strong bottom-line conversion delivering resilient net earnings.' }
          : v >= 5
          ? { tier: 'moderate', text: 'Moderate net profitability; monitor interest and tax efficiency.' }
          : { tier: 'concerning', text: 'Low or negative net margin eroding internal capital generation.' },
    }),
    buildRatio({
      id: 'roa',
      name: 'Return on Assets (ROA)',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: '(Net Profit ÷ Avg Total Assets) × 100',
      formulaShort: 'PAT / Avg TA',
      numerator: pat,
      numeratorLabel: 'Net Profit (PAT)',
      denominator: avgAssets.value,
      denominatorLabel: 'Total Assets',
      basis: avgAssets.basis,
      basisNote: avgAssets.basisNote,
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 8% · Moderate 4–7.9% · Concerning < 4%',
      description: 'Measures how efficiently total balance-sheet assets generate net profit.',
      isFinancialInst,
      previousValue: prevVal('roa'),
      evaluateHealth: (v) =>
        v >= 8
          ? { tier: 'healthy', text: 'High earnings efficiency extracted from total asset base.' }
          : v >= 4
          ? { tier: 'moderate', text: 'Steady asset productivity consistent with moderate capital intensity.' }
          : { tier: 'concerning', text: 'Weak return generated per unit of deployed assets.' },
    }),
    buildRatio({
      id: 'roe',
      name: 'Return on Equity (ROE)',
      category: 'profitability',
      unit: '%',
      scale: 100,
      decimals: 1,
      formula: "(Net Profit ÷ Avg Shareholders' Equity) × 100",
      formulaShort: 'PAT / Avg Eq',
      numerator: pat,
      numeratorLabel: 'Net Profit (PAT)',
      denominator: avgEquity.value,
      denominatorLabel: "Shareholders' Equity",
      basis: avgEquity.basis,
      basisNote: avgEquity.basisNote,
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 15% · Moderate 9–14.9% · Concerning < 9%',
      description: 'Profit earned for shareholders relative to average book equity.',
      isFinancialInst,
      previousValue: prevVal('roe'),
      evaluateHealth: (v) =>
        v >= 15
          ? { tier: 'healthy', text: 'Attractive shareholder return exceeding typical corporate cost of equity.' }
          : v >= 9
          ? { tier: 'moderate', text: 'Moderate equity return; review margin and leverage balance.' }
          : { tier: 'concerning', text: 'Subdued return on equity signaling capital efficiency drag.' },
    }),

    // ---------- LEVERAGE ----------
    buildRatio({
      id: 'debtToEquity',
      name: 'Debt-to-Equity',
      category: 'leverage',
      unit: 'x',
      formula: "Total Debt ÷ Shareholders' Equity",
      formulaShort: 'Debt / Eq',
      numerator: totalDebt,
      numeratorLabel: 'Total Debt',
      denominator: equity,
      denominatorLabel: "Shareholders' Equity",
      higherIsBetter: false,
      thresholdLabel: 'Illustrative: Healthy ≤ 0.75x · Moderate 0.76–1.30x · Concerning > 1.30x',
      description: 'Compares interest-bearing borrowings against equity cushion.',
      isFinancialInst,
      previousValue: prevVal('debtToEquity'),
      evaluateHealth: (v) =>
        v < 0
          ? { tier: 'concerning', text: 'Negative equity cushion indicates severe solvency distress.' }
          : v <= 0.75
          ? { tier: 'healthy', text: 'Conservative capital structure with strong equity buffer.' }
          : v <= 1.3
          ? { tier: 'moderate', text: 'Balanced leverage; keep debt service coverage under watch.' }
          : { tier: 'concerning', text: 'High leverage amplifying interest-rate and refinancing risk.' },
    }),
    buildRatio({
      id: 'debtRatio',
      name: 'Debt Ratio',
      category: 'leverage',
      unit: 'x',
      formula: 'Total Liabilities ÷ Total Assets',
      formulaShort: 'TL / TA',
      numerator: totalLiabilities,
      numeratorLabel: 'Total Liabilities',
      denominator: totalAssets,
      denominatorLabel: 'Total Assets',
      higherIsBetter: false,
      thresholdLabel: 'Illustrative: Healthy ≤ 0.50x · Moderate 0.51–0.65x · Concerning > 0.65x',
      description: 'Share of total corporate assets financed through external liabilities.',
      isFinancialInst,
      previousValue: prevVal('debtRatio'),
      evaluateHealth: (v) =>
        v <= 0.5
          ? { tier: 'healthy', text: 'At least half of assets are funded by equity rather than obligations.' }
          : v <= 0.65
          ? { tier: 'moderate', text: 'Moderate liability funding claim across the asset base.' }
          : { tier: 'concerning', text: 'Heavy external claim share on total corporate assets.' },
    }),
    buildRatio({
      id: 'interestCoverage',
      name: 'Interest Coverage Ratio',
      category: 'leverage',
      unit: 'x',
      formula: 'EBIT ÷ Finance Costs',
      formulaShort: 'EBIT / Int',
      numerator: ebit,
      numeratorLabel: 'EBIT',
      denominator: financeCosts,
      denominatorLabel: 'Finance Costs',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 4.00x · Moderate 2.00–3.99x · Concerning < 2.00x',
      description: 'Number of times operating profit covers annual interest charges.',
      isFinancialInst,
      previousValue: prevVal('interestCoverage'),
      evaluateHealth: (v) =>
        v >= 4.0
          ? { tier: 'healthy', text: 'Ample operating earnings buffer to comfortably service interest.' }
          : v >= 2.0
          ? { tier: 'moderate', text: 'Adequate coverage, though exposed to floating-rate hikes.' }
          : { tier: 'concerning', text: 'Weak interest coverage raising default and covenant stress risk.' },
    }),

    // ---------- EFFICIENCY ----------
    buildRatio({
      id: 'assetTurnover',
      name: 'Asset Turnover',
      category: 'efficiency',
      unit: 'x',
      formula: 'Revenue ÷ Avg Total Assets',
      formulaShort: 'Rev / Avg TA',
      numerator: revenue,
      numeratorLabel: 'Revenue',
      denominator: avgAssets.value,
      denominatorLabel: 'Total Assets',
      basis: avgAssets.basis,
      basisNote: avgAssets.basisNote,
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 1.10x · Moderate 0.70–1.09x · Concerning < 0.70x',
      description: 'Revenue generated per rupee of average total assets deployed.',
      isFinancialInst,
      previousValue: prevVal('assetTurnover'),
      evaluateHealth: (v) =>
        v >= 1.1
          ? { tier: 'healthy', text: 'Strong revenue generation efficiency from deployed assets.' }
          : v >= 0.7
          ? { tier: 'moderate', text: 'Moderate asset utilization; common in asset-heavy operations.' }
          : { tier: 'concerning', text: 'Low asset turnover indicating underutilized capacity or high asset base.' },
    }),
    buildRatio({
      id: 'inventoryTurnover',
      name: 'Inventory Turnover',
      category: 'efficiency',
      unit: 'x',
      formula: 'COGS ÷ Avg Inventory',
      formulaShort: 'COGS / Avg Inv',
      numerator: cogs,
      numeratorLabel: 'Cost of Goods Sold',
      denominator: avgInventory.value,
      denominatorLabel: 'Inventory',
      basis: avgInventory.basis,
      basisNote: avgInventory.basisNote,
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 4.00x · Moderate 2.50–3.99x · Concerning < 2.50x',
      description: 'Times per year inventory is sold and replenished during operations.',
      isFinancialInst,
      previousValue: prevVal('inventoryTurnover'),
      evaluateHealth: (v) =>
        v >= 4.0
          ? { tier: 'healthy', text: 'Lean, fast-moving inventory reducing carrying and obsolescence risk.' }
          : v >= 2.5
          ? { tier: 'moderate', text: 'Normal stock cycle; watch seasonal inventory build-ups.' }
          : { tier: 'concerning', text: 'Slow inventory movement tying up working capital.' },
    }),
    buildRatio({
      id: 'receivablesTurnover',
      name: 'Receivables Turnover',
      category: 'efficiency',
      unit: 'x',
      formula: 'Revenue (proxy for credit sales) ÷ Avg Accounts Receivable',
      formulaShort: 'Rev / Avg AR',
      numerator: revenue,
      numeratorLabel: 'Revenue (Credit Sales Proxy)',
      denominator: avgReceivables.value,
      denominatorLabel: 'Accounts Receivable',
      basis: avgReceivables.basis,
      basisNote: avgReceivables.basisNote,
      assumption: 'Uses Revenue as a proxy for credit sales because credit-only sales are unavailable.',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 6.00x · Moderate 4.00–5.99x · Concerning < 4.00x',
      description: 'Efficiency of collecting cash from customer credit accounts per year.',
      isFinancialInst,
      previousValue: prevVal('receivablesTurnover'),
      evaluateHealth: (v) =>
        v >= 6.0
          ? { tier: 'healthy', text: 'Prompt receivable collections supporting strong cash conversion.' }
          : v >= 4.0
          ? { tier: 'moderate', text: 'Typical B2B collection cadence; monitor overdue ageing.' }
          : { tier: 'concerning', text: 'Slow customer collections increasing working-capital strain.' },
    }),

    // ---------- CASH FLOW ----------
    buildRatio({
      id: 'ocfRatio',
      name: 'Operating Cash Flow Ratio',
      category: 'cashFlow',
      unit: 'x',
      formula: 'Operating Cash Flow ÷ Current Liabilities',
      formulaShort: 'OCF / CL',
      numerator: ocf,
      numeratorLabel: 'Operating Cash Flow',
      denominator: currentLiabilities,
      denominatorLabel: 'Current Liabilities',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 0.70x · Moderate 0.35–0.69x · Concerning < 0.35x',
      description: 'Measures how well annual cash generated from operations covers current liabilities.',
      isFinancialInst,
      previousValue: prevVal('ocfRatio'),
      evaluateHealth: (v) =>
        v >= 0.7
          ? { tier: 'healthy', text: 'Strong cash-backed ability to meet short-term commitments.' }
          : v >= 0.35
          ? { tier: 'moderate', text: 'Moderate operating cash coverage relative to near-term dues.' }
          : { tier: 'concerning', text: 'Weak cash generation relative to current obligations.' },
    }),
    buildRatio({
      id: 'cashFlowToDebt',
      name: 'Cash Flow to Debt',
      category: 'cashFlow',
      unit: 'x',
      formula: 'Operating Cash Flow ÷ Total Debt',
      formulaShort: 'OCF / Debt',
      numerator: ocf,
      numeratorLabel: 'Operating Cash Flow',
      denominator: totalDebt,
      denominatorLabel: 'Total Debt',
      higherIsBetter: true,
      thresholdLabel: 'Illustrative: Healthy ≥ 0.35x · Moderate 0.20–0.34x · Concerning < 0.20x',
      description: 'Annual operating cash flow as a fraction of total debt (repayment velocity).',
      isFinancialInst,
      previousValue: prevVal('cashFlowToDebt'),
      evaluateHealth: (v) =>
        v >= 0.35
          ? { tier: 'healthy', text: 'Strong debt-payback capacity (~3 years or less of OCF).' }
          : v >= 0.2
          ? { tier: 'moderate', text: 'Manageable debt repayment horizon (~3–5 years of OCF).' }
          : { tier: 'concerning', text: 'Low cash-flow coverage signaling extended refinancing dependence.' },
    }),
  ];

  const byId = {};
  const byCategory = {
    liquidity: [],
    profitability: [],
    leverage: [],
    efficiency: [],
    cashFlow: [],
  };
  const counts = { healthy: 0, moderate: 0, concerning: 0, notApplicable: 0, unavailable: 0 };

  ratios.forEach((r) => {
    byId[r.id] = r;
    if (byCategory[r.category]) byCategory[r.category].push(r);
    if (r.health === 'healthy') counts.healthy += 1;
    else if (r.health === 'moderate') counts.moderate += 1;
    else if (r.health === 'concerning') counts.concerning += 1;
    else if (r.health === 'not-applicable') counts.notApplicable += 1;
    else counts.unavailable += 1;
  });

  return {
    year: currentModel?.year || 'Unknown FY',
    isFinancialInst,
    ratios,
    byId,
    byCategory,
    counts,
  };
}

/**
 * Computes ratio bundles across ALL sorted financial years for a company,
 * automatically chaining opening balances and YoY comparisons.
 */
export function computeCompanyRatioSeries(threeStatementModels = [], options = {}) {
  const byYear = [];
  let prevModel = null;
  let prevRatiosById = null;

  threeStatementModels.forEach((model) => {
    const bundle = computeRatiosForYear(model, prevModel, prevRatiosById, options);
    byYear.push(bundle);
    prevModel = model;
    prevRatiosById = bundle.byId;
  });

  return {
    years: byYear.map((b) => b.year),
    byYear,
    latest: byYear[byYear.length - 1] || null,
    isFinancialInst: isFinancialInstitutionIndustry(options.industry),
  };
}
