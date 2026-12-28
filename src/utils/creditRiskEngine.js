// Pure JavaScript Rule-Based Credit Risk Scoring Engine — FinSight Phase 5
// Zero React dependencies. Consumes Phase 4 ratio bundles derived from Phase 3 statements.
//
// Scale: 0–100 where HIGHER SCORE = HIGHER CREDIT RISK (strictly consistent).
//   0–20  : Low Risk
//   21–40 : Moderate Risk
//   41–60 : Elevated Risk
//   61–80 : High Risk
//   81–100: Critical Risk
//
// DISCLAIMER: Deterministic illustrative educational scoring model — NOT an actual
// bank internal credit rating, probability of default, or lending approval decision.

import { round2 } from './threeStatements.js';

export const MINIMUM_WEIGHT_COVERAGE = 0.6; // Require >= 60% of dimension weights to produce an overall score

export const RISK_BANDS = [
  { id: 'low', label: 'Low Risk', min: 0, max: 20, summary: 'Strong financial resilience across liquidity, margins, leverage, and cash generation.' },
  { id: 'moderate', label: 'Moderate Risk', min: 21, max: 40, summary: 'Generally sound profile with minor areas warranting routine monitoring.' },
  { id: 'elevated', label: 'Elevated Risk', min: 41, max: 60, summary: 'Mixed financial indicators; tighter credit covenants or active watch recommended.' },
  { id: 'high', label: 'High Risk', min: 61, max: 80, summary: 'Material balance-sheet, liquidity, or cash-flow vulnerabilities observed.' },
  { id: 'critical', label: 'Critical Risk', min: 81, max: 100, summary: 'Severe financial stress signals requiring urgent capital or restructuring review.' },
];

export const RISK_DIMENSIONS = [
  {
    id: 'liquidity',
    label: 'Liquidity Risk',
    weight: 0.2,
    description: 'Ability to satisfy short-term obligations from current and liquid assets.',
    metrics: [
      {
        ratioId: 'currentRatio',
        weight: 0.45,
        anchors: [
          [2.6, 4],
          [1.8, 16],
          [1.4, 34],
          [1.1, 58],
          [0.85, 80],
          [0.45, 96],
        ],
      },
      {
        ratioId: 'quickRatio',
        weight: 0.35,
        anchors: [
          [2.0, 4],
          [1.3, 18],
          [1.0, 32],
          [0.75, 56],
          [0.5, 80],
          [0.25, 96],
        ],
      },
      {
        ratioId: 'cashRatio',
        weight: 0.2,
        anchors: [
          [0.9, 6],
          [0.5, 18],
          [0.3, 38],
          [0.18, 60],
          [0.08, 82],
          [0.02, 95],
        ],
      },
    ],
  },
  {
    id: 'profitability',
    label: 'Profitability Risk',
    weight: 0.2,
    description: 'Sustainability of operating margins and returns on assets and equity.',
    metrics: [
      {
        ratioId: 'netMargin',
        weight: 0.35,
        anchors: [
          [20, 4],
          [14, 16],
          [9, 34],
          [5, 54],
          [1, 78],
          [-5, 97],
        ],
      },
      {
        ratioId: 'ebitdaMargin',
        weight: 0.25,
        anchors: [
          [28, 4],
          [20, 16],
          [14, 34],
          [9, 56],
          [4, 78],
          [-2, 96],
        ],
      },
      {
        ratioId: 'roa',
        weight: 0.2,
        anchors: [
          [14, 5],
          [9, 18],
          [5, 38],
          [2.5, 60],
          [0, 82],
          [-4, 97],
        ],
      },
      {
        ratioId: 'roe',
        weight: 0.2,
        anchors: [
          [22, 5],
          [16, 18],
          [10, 38],
          [5, 58],
          [0, 82],
          [-6, 97],
        ],
      },
    ],
  },
  {
    id: 'leverage',
    label: 'Leverage Risk',
    weight: 0.25,
    description: 'Capital-structure reliance on borrowings and total external liabilities.',
    metrics: [
      {
        ratioId: 'debtToEquity',
        weight: 0.6,
        lowerIsBetter: true,
        // Special handling: negative equity always maps to critical risk (98)
        anchors: [
          [0.0, 4],
          [0.35, 14],
          [0.75, 28],
          [1.2, 52],
          [1.8, 74],
          [3.0, 96],
        ],
      },
      {
        ratioId: 'debtRatio',
        weight: 0.4,
        lowerIsBetter: true,
        anchors: [
          [0.2, 6],
          [0.38, 18],
          [0.52, 36],
          [0.65, 58],
          [0.8, 80],
          [0.95, 96],
        ],
      },
    ],
  },
  {
    id: 'debtServicing',
    label: 'Debt Servicing Risk',
    weight: 0.15,
    description: 'Earnings cushion available to meet recurring interest obligations.',
    metrics: [
      {
        ratioId: 'interestCoverage',
        weight: 1.0,
        anchors: [
          [10.0, 4],
          [6.0, 15],
          [4.0, 28],
          [2.5, 50],
          [1.5, 74],
          [0.5, 96],
        ],
      },
    ],
  },
  {
    id: 'cashFlow',
    label: 'Cash Flow Risk',
    weight: 0.2,
    description: 'Operating cash-flow coverage of near-term liabilities and total debt.',
    metrics: [
      {
        ratioId: 'ocfRatio',
        weight: 0.5,
        anchors: [
          [1.2, 4],
          [0.8, 16],
          [0.5, 34],
          [0.25, 58],
          [0.05, 80],
          [-0.2, 97],
        ],
      },
      {
        ratioId: 'cashFlowToDebt',
        weight: 0.5,
        anchors: [
          [0.6, 5],
          [0.38, 18],
          [0.24, 36],
          [0.14, 58],
          [0.04, 80],
          [-0.1, 97],
        ],
      },
    ],
  },
];

export const RISK_METHODOLOGY_NOTES = [
  'Weighted Risk Score ranges from 0 to 100, where HIGHER scores strictly represent HIGHER credit risk (0–20 Low, 21–40 Moderate, 41–60 Elevated, 61–80 High, 81–100 Critical).',
  'Dimension weights sum to 100%: Leverage (25%), Liquidity (20%), Profitability (20%), Cash Flow (20%), and Debt Servicing (15%).',
  'Each underlying Phase 4 financial ratio maps deterministically via piecewise-linear interpolation between anchor points (clamped to 0–100). No random or hardcoded company scores are used.',
  'Missing ratios and zero denominators are NEVER treated as zero or silently awarded a healthy score. When less than 60% of total dimension weight is available, the engine reports Insufficient Data.',
  'When 60%–99% of weight is available, the overall score is renormalized across available dimensions and flagged clearly as partial coverage.',
  'This model is an illustrative, educational portfolio risk framework — NOT a formal bank credit rating, Basel PD/LGD model, or lending decision.',
];

const IMPROVEMENT_MAP = {
  liquidity: {
    title: 'Strengthen Liquidity Cushion',
    action: 'Accelerate receivable collections, trim excess inventory, or refinance short-term borrowings into longer-tenor facilities to raise Current and Quick ratios.',
  },
  profitability: {
    title: 'Expand Operating & Net Margins',
    action: 'Review direct-material pass-through clauses, rationalize fixed SG&A overhead, and prioritize higher-margin product lines to improve ROA and ROE.',
  },
  leverage: {
    title: 'De-lever Capital Structure',
    action: 'Direct free cash flow toward scheduled debt reduction, restrain debt-funded expansion, and retain earnings to lower Debt-to-Equity and Debt Ratio.',
  },
  debtServicing: {
    title: 'Bolster Interest Coverage',
    action: 'Hedge floating-rate debt exposure, pursue lower-cost refinancing options, and stabilize EBIT to build a wider Interest Coverage buffer.',
  },
  cashFlow: {
    title: 'Improve Operating Cash Conversion',
    action: 'Tighten working-capital cycles (DSO/DIO/DPO) so accounting profits convert reliably into Operating Cash Flow covering near-term dues and debt.',
  },
};

export function classifyRiskScore(score) {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return {
      id: 'insufficient',
      label: 'Insufficient Data',
      min: null,
      max: null,
      summary: 'Essential financial statement inputs are missing; a reliable risk score cannot be computed.',
    };
  }
  const rounded = Math.max(0, Math.min(100, Math.round(score)));
  const band = RISK_BANDS.find((b) => rounded >= b.min && rounded <= b.max) || RISK_BANDS[RISK_BANDS.length - 1];
  return band;
}

/**
 * Deterministic piecewise-linear interpolation over anchor pairs [ratioValue, riskScore].
 * Supports both descending anchors (higher ratio = lower risk) and ascending anchors (lower ratio = lower risk).
 */
export function interpolateRisk(value, anchors, opts = {}) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;

  // Negative equity for Debt-to-Equity is always critical risk
  if (opts.lowerIsBetter && opts.ratioId === 'debtToEquity' && value < 0) {
    return 98;
  }

  const ascending = anchors[0][0] < anchors[anchors.length - 1][0];

  if (ascending) {
    if (value <= anchors[0][0]) return anchors[0][1];
    if (value >= anchors[anchors.length - 1][0]) return anchors[anchors.length - 1][1];
    for (let i = 0; i < anchors.length - 1; i += 1) {
      const [x1, y1] = anchors[i];
      const [x2, y2] = anchors[i + 1];
      if (value >= x1 && value <= x2) {
        const t = x2 === x1 ? 0 : (value - x1) / (x2 - x1);
        return Math.round(y1 + t * (y2 - y1));
      }
    }
  } else {
    if (value >= anchors[0][0]) return anchors[0][1];
    if (value <= anchors[anchors.length - 1][0]) return anchors[anchors.length - 1][1];
    for (let i = 0; i < anchors.length - 1; i += 1) {
      const [x1, y1] = anchors[i];
      const [x2, y2] = anchors[i + 1];
      if (value <= x1 && value >= x2) {
        const t = x1 === x2 ? 0 : (x1 - value) / (x1 - x2);
        return Math.round(y1 + t * (y2 - y1));
      }
    }
  }

  return 50;
}

/**
 * Evaluates a single company financial year from its Phase 4 ratio bundle.
 */
export function assessCreditRiskForYear(ratioBundle) {
  if (!ratioBundle || !ratioBundle.byId) {
    return {
      year: ratioBundle?.year || 'Unknown FY',
      overallScore: null,
      status: 'insufficient-data',
      classification: classifyRiskScore(null),
      isFinancialInst: Boolean(ratioBundle?.isFinancialInst),
      coveragePct: 0,
      partialCoverage: false,
      categories: [],
      positiveIndicators: [],
      negativeIndicators: [],
      keyRiskDrivers: [],
      alerts: [
        {
          severity: 'warning',
          title: 'Insufficient Financial Data',
          detail: 'No financial ratios are available for this period. Add complete financial statement records to generate a risk score.',
        },
      ],
      recommendations: [],
      missingItems: ['All ratio categories'],
    };
  }

  const byId = ratioBundle.byId;
  const categories = [];
  const allMetrics = [];
  const missingItems = [];

  let weightedRiskSum = 0;
  let availableWeight = 0;

  RISK_DIMENSIONS.forEach((dim) => {
    let dimRiskSum = 0;
    let dimAvailWeight = 0;
    const dimMissing = [];
    const evaluatedMetrics = [];

    dim.metrics.forEach((mDef) => {
      const ratio = byId[mDef.ratioId];
      if (!ratio || ratio.status !== 'ok' || ratio.value === null) {
        const reason =
          ratio?.status === 'zero-denominator'
            ? `N/A (${ratio.statusMessage})`
            : ratio?.statusMessage || 'Missing required statement input';
        dimMissing.push(`${ratio?.name || mDef.ratioId}: ${reason}`);
        missingItems.push(ratio?.name || mDef.ratioId);
        evaluatedMetrics.push({
          ratioId: mDef.ratioId,
          name: ratio?.name || mDef.ratioId,
          formatted: ratio?.formatted || 'Missing',
          value: null,
          status: ratio?.status || 'missing',
          statusMessage: reason,
          weightInCategory: mDef.weight,
          riskScore: null,
          polarity: 'unavailable',
          explanation: reason,
        });
        return;
      }

      const riskScore = interpolateRisk(ratio.value, mDef.anchors, {
        lowerIsBetter: mDef.lowerIsBetter,
        ratioId: mDef.ratioId,
      });

      const polarity = riskScore <= 28 ? 'positive' : riskScore >= 55 ? 'negative' : 'neutral';
      const bandLabel = classifyRiskScore(riskScore).label;
      const explanation = `${ratio.name} at ${ratio.formatted} maps to ${riskScore}/100 (${bandLabel}).`;

      dimRiskSum += riskScore * mDef.weight;
      dimAvailWeight += mDef.weight;

      const entry = {
        ratioId: mDef.ratioId,
        name: ratio.name,
        categoryId: dim.id,
        categoryLabel: dim.label,
        formatted: ratio.formatted,
        value: ratio.value,
        yoyFormatted: ratio.yoyFormatted,
        status: 'scored',
        weightInCategory: mDef.weight,
        riskScore,
        polarity,
        explanation,
      };
      evaluatedMetrics.push(entry);
      allMetrics.push(entry);
    });

    const hasScore = dimAvailWeight > 0;
    const catScore = hasScore ? Math.round(dimRiskSum / dimAvailWeight) : null;
    const catStatus =
      dimAvailWeight === 0
        ? 'insufficient-data'
        : dimAvailWeight < 0.999
        ? 'partial'
        : 'complete';

    if (hasScore) {
      weightedRiskSum += catScore * dim.weight;
      availableWeight += dim.weight;
    }

    categories.push({
      id: dim.id,
      label: dim.label,
      description: dim.description,
      weight: dim.weight,
      weightPct: Math.round(dim.weight * 100),
      score: catScore,
      classification: classifyRiskScore(catScore),
      contribution: null, // populated below after renormalization
      rawWeightedPoints: hasScore ? round2(catScore * dim.weight) : null,
      status: catStatus,
      coveragePct: Math.round(dimAvailWeight * 100),
      missingRatios: dimMissing,
      metrics: evaluatedMetrics,
    });
  });

  const coveragePct = Math.round(availableWeight * 100);
  const sufficient = availableWeight >= MINIMUM_WEIGHT_COVERAGE;
  const partialCoverage = sufficient && availableWeight < 0.999;

  const overallScore = sufficient ? Math.round(weightedRiskSum / availableWeight) : null;
  const classification = classifyRiskScore(overallScore);

  // Assign each category's exact contribution points to the final score
  categories.forEach((cat) => {
    if (sufficient && cat.score !== null) {
      cat.contribution = round2((cat.score * cat.weight) / availableWeight);
    } else if (cat.score !== null) {
      cat.contribution = round2(cat.score * cat.weight);
    } else {
      cat.contribution = null;
    }
  });

  // Positive & negative indicators sorted by extremity
  const positiveIndicators = [...allMetrics]
    .filter((m) => m.riskScore <= 30)
    .sort((a, b) => a.riskScore - b.riskScore)
    .slice(0, 5);

  const negativeIndicators = [...allMetrics]
    .filter((m) => m.riskScore >= 48)
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5);

  // Key risk drivers: top scored dimensions by contribution
  const keyRiskDrivers = [...categories]
    .filter((c) => c.score !== null)
    .sort((a, b) => (b.contribution ?? 0) - (a.contribution ?? 0))
    .map((c) => ({
      id: c.id,
      label: c.label,
      score: c.score,
      weightPct: c.weightPct,
      contribution: c.contribution,
      classification: c.classification,
      topMetric: [...c.metrics]
        .filter((m) => m.riskScore !== null)
        .sort((a, b) => b.riskScore - a.riskScore)[0] || null,
    }));

  // Alerts
  const alerts = [];
  if (ratioBundle.isFinancialInst) {
    alerts.push({
      severity: 'info',
      title: 'Financial Institution Sector Notice',
      detail: 'This entity is classified under Banking / Financial Services. Industrial balance-sheet risk thresholds are educational only and omit regulatory metrics (CET1, GNPA, LCR).',
    });
  }
  if (!sufficient) {
    alerts.push({
      severity: 'warning',
      title: 'Insufficient Data for Composite Score',
      detail: `Only ${coveragePct}% of required risk weight is available (minimum ${Math.round(MINIMUM_WEIGHT_COVERAGE * 100)}%). Missing inputs are not treated as zero.`,
    });
  } else if (partialCoverage) {
    alerts.push({
      severity: 'warning',
      title: `Partial Data Coverage (${coveragePct}%)`,
      detail: `Composite score is renormalized over available dimensions. Complete missing inputs (${missingItems.slice(0, 3).join(', ')}) for full coverage.`,
    });
  }

  categories.forEach((cat) => {
    if (cat.score === null) return;
    if (cat.score >= 61) {
      alerts.push({
        severity: cat.score >= 81 ? 'critical' : 'high',
        title: `${cat.label}: ${cat.classification.label} (${cat.score}/100)`,
        detail:
          cat.metrics
            .filter((m) => m.riskScore !== null)
            .sort((a, b) => b.riskScore - a.riskScore)[0]?.explanation ||
          `${cat.label} is significantly elevating the overall credit risk profile.`,
      });
    } else if (cat.score >= 41) {
      alerts.push({
        severity: 'warning',
        title: `${cat.label} Watch (${cat.score}/100)`,
        detail:
          cat.metrics
            .filter((m) => m.riskScore !== null)
            .sort((a, b) => b.riskScore - a.riskScore)[0]?.explanation ||
          `${cat.label} sits in the Elevated Risk band.`,
      });
    }
  });

  if (alerts.length === 0 && overallScore !== null) {
    alerts.push({
      severity: 'low',
      title: 'No Material Risk Alerts Triggered',
      detail: `All ${categories.length} evaluated dimensions sit within Low or Moderate risk bounds for ${ratioBundle.year}.`,
    });
  }

  // Targeted improvement recommendations for weakest dimensions
  const recommendations = [...categories]
    .filter((c) => c.score !== null && c.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((c) => ({
      dimensionId: c.id,
      dimensionLabel: c.label,
      score: c.score,
      priority: c.score >= 61 ? 'High Priority' : c.score >= 41 ? 'Medium Priority' : 'Monitor',
      ...IMPROVEMENT_MAP[c.id],
    }));

  if (recommendations.length === 0 && sufficient) {
    recommendations.push({
      dimensionId: 'maintain',
      dimensionLabel: 'Resilience Maintenance',
      score: overallScore,
      priority: 'Maintain',
      title: 'Preserve Conservative Financial Buffers',
      action: 'Continue maintaining strong liquidity, disciplined leverage, and cash-backed earnings across future expansion cycles.',
    });
  }

  return {
    year: ratioBundle.year,
    overallScore,
    status: sufficient ? (partialCoverage ? 'partial' : 'scored') : 'insufficient-data',
    classification,
    isFinancialInst: Boolean(ratioBundle.isFinancialInst),
    coveragePct,
    partialCoverage,
    categories,
    positiveIndicators,
    negativeIndicators,
    keyRiskDrivers,
    alerts,
    recommendations,
    missingItems,
  };
}

/**
 * Assesses credit risk across ALL financial years of a company.
 */
export function assessCompanyCreditRiskSeries(ratioEngine) {
  const bundles = ratioEngine?.byYear || [];
  const byYear = bundles.map((bundle) => assessCreditRiskForYear(bundle));
  return {
    years: byYear.map((b) => b.year),
    byYear,
    latest: byYear[byYear.length - 1] || null,
    isFinancialInst: Boolean(ratioEngine?.isFinancialInst),
  };
}
