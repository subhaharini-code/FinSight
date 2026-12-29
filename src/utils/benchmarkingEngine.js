// Pure JavaScript Multi-Company Benchmarking Engine — FinSight Phase 6
// Zero React dependencies. Consumes hydrated Phase 2–5 company objects dynamically.

import { isFinancialInstitutionIndustry } from './financialRatios.js';
import { round2 } from './threeStatements.js';

export const CORE_BENCHMARK_METRICS = [
  { id: 'revenue', label: 'Revenue', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: true },
  { id: 'ebitda', label: 'EBITDA', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: true },
  { id: 'ebit', label: 'EBIT', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: true },
  { id: 'pat', label: 'Net Profit (PAT)', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: true },
  { id: 'totalAssets', label: 'Total Assets', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: true },
  { id: 'totalDebt', label: 'Total Debt', unit: ' Cr', prefix: '₹', decimals: 1, higherIsBetter: false },
];

export const BENCHMARK_GUIDELINE_NOTES = [
  'All peer metrics are pulled dynamically from stored financial statements, Phase 4 ratios, and Phase 5 credit risk scores — never hardcoded.',
  'Strongest and weakest performer highlights are illustrative relative comparisons across only the selected peers with valid numeric data.',
  'If a selected company lacks the chosen target financial year, its latest available year is shown with an explicit Year Mismatch indicator.',
  'Industrial corporate benchmarks should NOT be applied directly to Banks, NBFCs, or Financial Services entities.',
];

/**
 * Finds the best/worst company IDs for a list of { id, value } entries.
 * Returns { strongestId, weakestId } or nulls if < 2 valid comparable numeric values.
 */
export function findExtremes(entries = [], higherIsBetter = true, suppress = false) {
  if (suppress) return { strongestId: null, weakestId: null };
  const valid = entries.filter(
    (e) => e.value !== null && e.value !== undefined && Number.isFinite(e.value)
  );
  if (valid.length < 2) return { strongestId: null, weakestId: null };

  const sorted = [...valid].sort((a, b) => (higherIsBetter ? b.value - a.value : a.value - b.value));
  const bestVal = sorted[0].value;
  const worstVal = sorted[sorted.length - 1].value;
  if (bestVal === worstVal) return { strongestId: null, weakestId: null };

  return {
    strongestId: sorted[0].id,
    weakestId: sorted[sorted.length - 1].id,
  };
}

/**
 * Builds a complete multi-company comparison model for 2–4 companies.
 */
export function compareCompanies({ companies = [], selectedIds = [], targetYear = '' }) {
  const uniqueIds = [...new Set(selectedIds)].slice(0, 4);
  const chosen = uniqueIds
    .map((id) => companies.find((c) => c.id === id))
    .filter(Boolean);

  // Collect union of all available financial years across selected companies
  const allYearsSet = new Set();
  chosen.forEach((c) => {
    (c.threeStatements || []).forEach((m) => allYearsSet.add(m.year));
  });
  const availableYears = [...allYearsSet].sort();

  const resolvedYear =
    targetYear && availableYears.includes(targetYear)
      ? targetYear
      : availableYears[availableYears.length - 1] || '';

  const peers = chosen.map((c) => {
    const models = c.threeStatements || [];
    const exactMatch = models.find((m) => m.year === resolvedYear) || null;
    const fallbackModel = !exactMatch && models.length > 0 ? models[models.length - 1] : null;
    const activeModel = exactMatch || fallbackModel;
    const actualYear = activeModel?.year || null;
    const yearMismatch = Boolean(resolvedYear && actualYear && actualYear !== resolvedYear);

    const ratioBundle = actualYear
      ? c.ratioEngine?.byYear?.find((b) => b.year === actualYear) || null
      : null;
    const riskAssessment = actualYear
      ? c.creditRiskEngine?.byYear?.find((b) => b.year === actualYear) || null
      : null;

    const isFinancialInst = isFinancialInstitutionIndustry(c.industry || c.sector);

    const core = {
      revenue: activeModel?.summary?.revenue ?? null,
      ebitda: activeModel?.summary?.ebitda ?? null,
      ebit: activeModel?.summary?.ebit ?? null,
      pat: activeModel?.summary?.netProfit ?? null,
      totalAssets: activeModel?.summary?.totalAssets ?? null,
      totalDebt: activeModel?.summary?.totalDebt ?? null,
    };

    return {
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      ticker: c.ticker,
      industry: c.industry || c.sector,
      isIllustrative: Boolean(c.isIllustrative),
      isFinancialInst,
      hasData: Boolean(activeModel),
      requestedYear: resolvedYear,
      actualYear,
      yearMismatch,
      core,
      ratiosById: ratioBundle?.byId || {},
      risk: riskAssessment,
    };
  });

  const hasYearMismatch = peers.some((p) => p.yearMismatch);
  const hasFinancialInstitution = peers.some((p) => p.isFinancialInst);
  const hasMixedIndustries = new Set(peers.map((p) => p.industry)).size > 1;
  const suppressIndustrialExtremes =
    hasFinancialInstitution && peers.some((p) => !p.isFinancialInst);

  // Core metric comparison rows with strongest/weakest tags
  const coreRows = CORE_BENCHMARK_METRICS.map((m) => {
    const entries = peers.map((p) => ({ id: p.id, value: p.core[m.id] }));
    const { strongestId, weakestId } = findExtremes(entries, m.higherIsBetter, false);
    return {
      ...m,
      values: peers.map((p) => ({
        id: p.id,
        value: p.core[m.id],
        formatted:
          p.core[m.id] !== null && p.core[m.id] !== undefined
            ? `${m.prefix}${round2(p.core[m.id]).toFixed(m.decimals)}${m.unit}`
            : 'Missing',
      })),
      strongestId,
      weakestId,
    };
  });

  // Collect all 17 ratio definitions from the first peer with ratio data
  const sampleRatioBundle = peers.find((p) => Object.keys(p.ratiosById).length > 0)?.ratiosById || {};
  const ratioDefs = Object.values(sampleRatioBundle);

  const ratioRows = ratioDefs.map((def) => {
    const entries = peers.map((p) => {
      const r = p.ratiosById[def.id];
      return { id: p.id, value: r?.status === 'ok' ? r.value : null };
    });
    const { strongestId, weakestId } = findExtremes(
      entries,
      def.higherIsBetter,
      suppressIndustrialExtremes
    );
    return {
      id: def.id,
      name: def.name,
      category: def.category,
      unit: def.unit,
      decimals: def.decimals,
      higherIsBetter: def.higherIsBetter,
      values: peers.map((p) => {
        const r = p.ratiosById[def.id];
        return {
          id: p.id,
          value: r?.status === 'ok' ? r.value : null,
          formatted: r ? r.formatted : 'Missing',
          status: r?.status || 'missing',
          health: r?.health || 'unavailable',
        };
      }),
      strongestId,
      weakestId,
    };
  });

  // Risk comparison rows (lower risk score = strongest!)
  const overallRiskExtremes = findExtremes(
    peers.map((p) => ({ id: p.id, value: p.risk?.overallScore ?? null })),
    false,
    suppressIndustrialExtremes
  );

  const riskDimensionIds = ['liquidity', 'profitability', 'leverage', 'debtServicing', 'cashFlow'];
  const riskDimensionLabels = {
    liquidity: 'Liquidity Risk',
    profitability: 'Profitability Risk',
    leverage: 'Leverage Risk',
    debtServicing: 'Debt Servicing Risk',
    cashFlow: 'Cash Flow Risk',
  };

  const riskCategoryRows = riskDimensionIds.map((dimId) => {
    const entries = peers.map((p) => {
      const cat = p.risk?.categories?.find((c) => c.id === dimId);
      return { id: p.id, value: cat?.score ?? null };
    });
    const { strongestId, weakestId } = findExtremes(entries, false, suppressIndustrialExtremes);
    return {
      id: dimId,
      label: riskDimensionLabels[dimId],
      values: peers.map((p) => {
        const cat = p.risk?.categories?.find((c) => c.id === dimId);
        return {
          id: p.id,
          value: cat?.score ?? null,
          label: cat?.classification?.label || 'Insufficient Data',
        };
      }),
      strongestId,
      weakestId,
    };
  });

  return {
    availableYears,
    resolvedYear,
    peers,
    coreRows,
    ratioRows,
    overallRisk: {
      values: peers.map((p) => ({
        id: p.id,
        score: p.risk?.overallScore ?? null,
        classification: p.risk?.classification?.label || 'Insufficient Data',
        bandId: p.risk?.classification?.id || 'insufficient',
      })),
      strongestId: overallRiskExtremes.strongestId,
      weakestId: overallRiskExtremes.weakestId,
    },
    riskCategoryRows,
    flags: {
      hasYearMismatch,
      hasFinancialInstitution,
      hasMixedIndustries,
      suppressIndustrialExtremes,
      insufficientPeers: peers.length < 2,
    },
  };
}
