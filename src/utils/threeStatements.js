// Pure JavaScript Accounting Engine for FinSight Phase 3 — Three Financial Statements
// Zero React dependencies. Strictly distinguishes MISSING data (null/undefined/'') from ACTUAL ZERO (0).
// Standardized unit: ₹ Crores (Cr). Statements are illustrative/user-entered and NOT claimed audited/verified.

export const BALANCE_TOLERANCE = 0.05; // ₹0.05 Cr rounding tolerance

export const ACCOUNTING_ASSUMPTIONS = [
  'All figures are presented in consistent units of ₹ Crores (Cr) unless otherwise noted.',
  'Statements represent illustrative demo data or user-entered management figures — they are not audited or regulator-verified.',
  'Missing inputs remain explicitly marked as Missing and are never silently coerced to zero.',
  'Income Statement strictly applies: Gross Profit = Revenue − COGS; EBITDA = Gross Profit + Other Operating Income − OpEx; EBIT = EBITDA − D&A; PBT = EBIT − Finance Costs; PAT = PBT − Tax Expense.',
  'Balance Sheet enforces the fundamental accounting identity: Total Assets = Total Liabilities + Total Shareholders’ Equity.',
  'Cash Flow Statement follows the Indirect Method presentation for Operating Activities (starting with Net Profit Before Tax, adjusting for non-cash D&A and working capital changes, and deducting cash Taxes Paid separately from accrual Tax Expense).',
];

export const THREE_STATEMENT_FIELD_DEFS = {
  income: [
    { key: 'revenue', label: 'Revenue', allowNegative: false, required: true, hint: 'Total operating revenue from goods & services' },
    { key: 'cogs', label: 'Cost of Goods Sold', allowNegative: false, required: true, hint: 'Direct materials, manufacturing & service costs' },
    { key: 'otherOperatingIncome', label: 'Other Operating Income', allowNegative: false, required: true, hint: 'Ancillary operating income, export incentives, scrap sales' },
    { key: 'operatingExpenses', label: 'Operating Expenses', allowNegative: false, required: true, hint: 'Employee benefits, SG&A and administrative expenses' },
    { key: 'depreciation', label: 'Depreciation & Amortization', allowNegative: false, required: true, hint: 'Non-cash allocation of tangible & intangible assets' },
    { key: 'financeCosts', label: 'Finance Costs / Interest Expense', allowNegative: false, required: true, hint: 'Interest on debt, leases and borrowing facilities' },
    { key: 'taxExpense', label: 'Tax Expense', allowNegative: true, required: true, hint: 'Current + deferred income tax (negative = net tax credit)' },
  ],
  balance: {
    currentAssets: [
      { key: 'cashAndEquivalents', label: 'Cash & Cash Equivalents', allowNegative: false, required: true, hint: 'Cash on hand, bank balances & liquid deposits' },
      { key: 'accountsReceivable', label: 'Accounts Receivable', allowNegative: false, required: true, hint: 'Trade receivables due within 12 months' },
      { key: 'inventory', label: 'Inventory', allowNegative: false, required: true, hint: 'Raw materials, WIP & finished goods' },
      { key: 'otherCurrentAssets', label: 'Other Current Assets', allowNegative: false, required: true, hint: 'Prepayments, short-term advances & tax assets' },
    ],
    nonCurrentAssets: [
      { key: 'ppe', label: 'Property, Plant & Equipment', allowNegative: false, required: true, hint: 'Net carrying value of tangible fixed assets' },
      { key: 'intangibleAssets', label: 'Intangible Assets', allowNegative: false, required: true, hint: 'Software, patents, trademarks & goodwill' },
      { key: 'otherNonCurrentAssets', label: 'Other Non-current Assets', allowNegative: false, required: true, hint: 'Long-term investments, deposits & deferred tax' },
    ],
    currentLiabilities: [
      { key: 'accountsPayable', label: 'Accounts Payable', allowNegative: false, required: true, hint: 'Trade payables owed to suppliers' },
      { key: 'shortTermBorrowings', label: 'Short-term Borrowings', allowNegative: false, required: true, hint: 'Overdrafts, WC loans & current debt maturities' },
      { key: 'otherCurrentLiabilities', label: 'Other Current Liabilities', allowNegative: false, required: true, hint: 'Accruals, customer advances & statutory dues' },
    ],
    nonCurrentLiabilities: [
      { key: 'longTermDebt', label: 'Long-term Debt', allowNegative: false, required: true, hint: 'Term loans, debentures & non-current borrowings' },
      { key: 'otherNonCurrentLiabilities', label: 'Other Non-current Liabilities', allowNegative: false, required: true, hint: 'Lease obligations, provisions & deferred tax' },
    ],
    equity: [
      { key: 'shareCapital', label: 'Share Capital', allowNegative: false, required: true, hint: 'Paid-up equity & preference share capital' },
      { key: 'retainedEarnings', label: 'Retained Earnings', allowNegative: true, required: true, hint: 'Accumulated undistributed profits (may be negative)' },
      { key: 'otherEquity', label: 'Other Equity', allowNegative: true, required: true, hint: 'Securities premium, reserves & OCI' },
    ],
  },
  cashFlow: {
    operating: [
      { key: 'profitBeforeTax', label: 'Net Profit Before Tax (Accrual)', allowNegative: true, required: true, hint: 'Starting point under Indirect Method (links to Income Statement PBT)' },
      { key: 'depreciation', label: 'Depreciation & Amortization (Non-cash)', allowNegative: false, required: true, hint: 'Non-cash expense added back to PBT' },
      { key: 'workingCapitalChanges', label: 'Changes in Working Capital', allowNegative: true, required: true, hint: 'Positive = cash inflow, Negative = cash tied up in AR/Inv/AP' },
      { key: 'taxesPaid', label: 'Taxes Paid (Cash Outflow)', allowNegative: false, required: true, hint: 'Enter as positive outflow; deducted to derive OCF (distinct from accrual tax)' },
    ],
    investing: [
      { key: 'capex', label: 'Capital Expenditure (Outflow)', allowNegative: false, required: true, hint: 'Enter as positive outflow spent on PPE/intangibles' },
      { key: 'investmentsNet', label: 'Purchase / Sale of Investments', allowNegative: true, required: true, hint: 'Positive = net proceeds from sales, Negative = net purchases' },
      { key: 'otherInvesting', label: 'Other Investing Activities', allowNegative: true, required: true, hint: 'Interest received, grants or asset disposal proceeds' },
    ],
    financing: [
      { key: 'borrowingsRaised', label: 'Borrowings Raised', allowNegative: false, required: true, hint: 'New term loans or debt issued (cash inflow)' },
      { key: 'debtRepaid', label: 'Debt Repaid (Outflow)', allowNegative: false, required: true, hint: 'Principal repayments entered as positive outflow' },
      { key: 'equityIssued', label: 'Equity Issued', allowNegative: false, required: true, hint: 'Fresh capital raised from shareholders' },
      { key: 'dividendsPaid', label: 'Dividends Paid (Outflow)', allowNegative: false, required: true, hint: 'Cash dividends paid entered as positive outflow' },
    ],
    bridge: [
      { key: 'openingCash', label: 'Opening Cash & Equivalents', allowNegative: false, required: true, hint: 'Beginning-of-period cash balance (prior FY closing cash)' },
    ],
  },
};

export function round2(val) {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Strictly parses an input value without treating missing values as 0.
 * Returns:
 *   null -> missing / empty
 *   NaN  -> invalid non-numeric string
 *   number -> valid numeric value (including 0)
 */
export function parseStrictNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const cleaned = trimmed.replace(/[₹,\s]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  return NaN;
}

function sumStrict(values) {
  const missing = values.filter((v) => v === null || v === undefined);
  const invalid = values.filter((v) => typeof v === 'number' && Number.isNaN(v));
  if (invalid.length > 0) return { value: null, complete: false, status: 'invalid' };
  if (missing.length > 0) return { value: null, complete: false, status: 'missing' };
  const total = values.reduce((acc, v) => acc + v, 0);
  return { value: round2(total), complete: true, status: 'ok' };
}

export function formatCr(val, showSign = false) {
  if (val === null || val === undefined) return 'Missing';
  if (Number.isNaN(val)) return 'Invalid';
  const abs = Math.abs(val).toLocaleString('en-IN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
  if (val < 0) return `(${abs})`;
  if (showSign && val > 0) return `+${abs}`;
  return abs;
}

export function pctChangeStrict(current, previous) {
  if (
    current === null ||
    previous === null ||
    current === undefined ||
    previous === undefined ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null;
  }
  return round2(((current - previous) / Math.abs(previous)) * 100);
}

/**
 * Extracts raw Three-Statement values from a Phase 2/3 financial year record.
 * NEVER fabricates missing sub-lines as zero.
 */
export function extractRawThreeStatement(fyRecord) {
  const ts = fyRecord?.threeStatements || null;
  const hasFullPhase3 = Boolean(ts);

  const pick = (nested, fallbackKey) => {
    if (nested !== undefined) return parseStrictNumber(nested);
    if (fallbackKey !== undefined && fyRecord && fallbackKey in fyRecord) {
      return parseStrictNumber(fyRecord[fallbackKey]);
    }
    return null;
  };

  return {
    source: hasFullPhase3 ? (ts.source || 'three-statement') : 'phase2-partial',
    hasFullPhase3,
    income: {
      revenue: pick(ts?.income?.revenue, 'revenue'),
      cogs: pick(ts?.income?.cogs, 'cogs'),
      otherOperatingIncome: pick(ts?.income?.otherOperatingIncome),
      operatingExpenses: pick(ts?.income?.operatingExpenses, 'operatingExpenses'),
      depreciation: pick(ts?.income?.depreciation, 'depreciation'),
      financeCosts: pick(ts?.income?.financeCosts, 'interestExpense'),
      taxExpense: pick(ts?.income?.taxExpense, 'taxExpense'),
      enteredEbitda: hasFullPhase3 ? null : parseStrictNumber(fyRecord?.ebitda),
    },
    balance: {
      cashAndEquivalents: pick(ts?.balance?.cashAndEquivalents, 'cashAndEquivalents'),
      accountsReceivable: pick(ts?.balance?.accountsReceivable),
      inventory: pick(ts?.balance?.inventory),
      otherCurrentAssets: pick(ts?.balance?.otherCurrentAssets),
      ppe: pick(ts?.balance?.ppe),
      intangibleAssets: pick(ts?.balance?.intangibleAssets),
      otherNonCurrentAssets: pick(ts?.balance?.otherNonCurrentAssets),
      accountsPayable: pick(ts?.balance?.accountsPayable),
      shortTermBorrowings: pick(ts?.balance?.shortTermBorrowings),
      otherCurrentLiabilities: pick(ts?.balance?.otherCurrentLiabilities),
      longTermDebt: pick(ts?.balance?.longTermDebt),
      otherNonCurrentLiabilities: pick(ts?.balance?.otherNonCurrentLiabilities),
      shareCapital: pick(ts?.balance?.shareCapital),
      retainedEarnings: pick(ts?.balance?.retainedEarnings),
      otherEquity: pick(ts?.balance?.otherEquity),
      // Fallback Phase 2 summary values (never silently replace granular missing items!)
      phase2TotalCurrentAssets: parseStrictNumber(fyRecord?.currentAssets),
      phase2TotalCurrentLiabilities: parseStrictNumber(fyRecord?.currentLiabilities),
      phase2TotalAssets: parseStrictNumber(fyRecord?.totalAssets),
      phase2TotalLiabilities: parseStrictNumber(fyRecord?.totalLiabilities),
      phase2TotalEquity: parseStrictNumber(fyRecord?.shareholdersEquity),
      phase2TotalDebt: parseStrictNumber(fyRecord?.totalDebt),
    },
    cashFlow: {
      profitBeforeTax: pick(ts?.cashFlow?.profitBeforeTax),
      depreciation: pick(ts?.cashFlow?.depreciation, 'depreciation'),
      workingCapitalChanges: pick(ts?.cashFlow?.workingCapitalChanges),
      taxesPaid: pick(ts?.cashFlow?.taxesPaid),
      capex: pick(ts?.cashFlow?.capex),
      investmentsNet: pick(ts?.cashFlow?.investmentsNet),
      otherInvesting: pick(ts?.cashFlow?.otherInvesting),
      borrowingsRaised: pick(ts?.cashFlow?.borrowingsRaised),
      debtRepaid: pick(ts?.cashFlow?.debtRepaid),
      equityIssued: pick(ts?.cashFlow?.equityIssued),
      dividendsPaid: pick(ts?.cashFlow?.dividendsPaid),
      openingCash: pick(ts?.cashFlow?.openingCash),
    },
  };
}

/**
 * Computes Income Statement subtotals & validation summary using exact formulas.
 */
export function computeIncomeStatement(rawIncome) {
  const inc = rawIncome;
  const grossProfit =
    inc.revenue !== null && inc.cogs !== null && Number.isFinite(inc.revenue) && Number.isFinite(inc.cogs)
      ? round2(inc.revenue - inc.cogs)
      : null;

  const ebitda =
    grossProfit !== null &&
    inc.otherOperatingIncome !== null &&
    inc.operatingExpenses !== null &&
    Number.isFinite(inc.otherOperatingIncome) &&
    Number.isFinite(inc.operatingExpenses)
      ? round2(grossProfit + inc.otherOperatingIncome - inc.operatingExpenses)
      : null;

  const ebit =
    ebitda !== null && inc.depreciation !== null && Number.isFinite(inc.depreciation)
      ? round2(ebitda - inc.depreciation)
      : null;

  const pbt =
    ebit !== null && inc.financeCosts !== null && Number.isFinite(inc.financeCosts)
      ? round2(ebit - inc.financeCosts)
      : null;

  const pat =
    pbt !== null && inc.taxExpense !== null && Number.isFinite(inc.taxExpense)
      ? round2(pbt - inc.taxExpense)
      : null;

  const missingFields = [];
  const errors = [];
  const warnings = [];

  THREE_STATEMENT_FIELD_DEFS.income.forEach((def) => {
    const val = inc[def.key];
    if (val === null) {
      missingFields.push(def.label);
    } else if (Number.isNaN(val)) {
      errors.push(`${def.label} is not a valid number.`);
    } else if (!def.allowNegative && val < 0) {
      errors.push(`${def.label} cannot be negative (${formatCr(val)}).`);
    }
  });

  if (missingFields.length > 0) {
    warnings.push(`Missing field(s): ${missingFields.join(', ')}. Subtotals requiring missing values are not assumed zero.`);
  }

  // Flag Phase 2 entered EBITDA discrepancy if present
  if (inc.enteredEbitda !== null && ebitda !== null) {
    const diff = round2(ebitda - inc.enteredEbitda);
    if (Math.abs(diff) > BALANCE_TOLERANCE) {
      warnings.push(
        `Calculated EBITDA (${formatCr(ebitda)}) differs from Phase 2 summary EBITDA (${formatCr(inc.enteredEbitda)}) by ₹${formatCr(Math.abs(diff))} Cr.`
      );
    }
  }

  if (inc.revenue !== null && inc.revenue > 0 && grossProfit !== null && grossProfit < 0) {
    warnings.push('Gross Profit is negative (COGS exceeds Revenue). Verify direct cost entries.');
  }

  const margins = {
    grossMargin: inc.revenue && grossProfit !== null ? round2((grossProfit / inc.revenue) * 100) : null,
    ebitdaMargin: inc.revenue && ebitda !== null ? round2((ebitda / inc.revenue) * 100) : null,
    ebitMargin: inc.revenue && ebit !== null ? round2((ebit / inc.revenue) * 100) : null,
    netMargin: inc.revenue && pat !== null ? round2((pat / inc.revenue) * 100) : null,
  };

  return {
    lines: {
      revenue: inc.revenue,
      cogs: inc.cogs,
      grossProfit,
      otherOperatingIncome: inc.otherOperatingIncome,
      operatingExpenses: inc.operatingExpenses,
      ebitda,
      depreciation: inc.depreciation,
      ebit,
      financeCosts: inc.financeCosts,
      pbt,
      taxExpense: inc.taxExpense,
      pat,
    },
    fallbackEbitda: inc.enteredEbitda,
    margins,
    validation: {
      status: errors.length > 0 ? 'error' : missingFields.length > 0 || warnings.length > 0 ? 'warning' : 'valid',
      isComplete: missingFields.length === 0 && errors.length === 0,
      missingFields,
      errors,
      warnings,
    },
  };
}

/**
 * Computes Balance Sheet subtotals and validates Total Assets === Total Liabilities + Equity.
 */
export function computeBalanceSheet(rawBalance) {
  const b = rawBalance;

  const currentAssetsRes = sumStrict([
    b.cashAndEquivalents,
    b.accountsReceivable,
    b.inventory,
    b.otherCurrentAssets,
  ]);
  const nonCurrentAssetsRes = sumStrict([
    b.ppe,
    b.intangibleAssets,
    b.otherNonCurrentAssets,
  ]);
  const totalAssetsRes = sumStrict([currentAssetsRes.value, nonCurrentAssetsRes.value]);

  const currentLiabilitiesRes = sumStrict([
    b.accountsPayable,
    b.shortTermBorrowings,
    b.otherCurrentLiabilities,
  ]);
  const nonCurrentLiabilitiesRes = sumStrict([
    b.longTermDebt,
    b.otherNonCurrentLiabilities,
  ]);
  const totalLiabilitiesRes = sumStrict([currentLiabilitiesRes.value, nonCurrentLiabilitiesRes.value]);

  const totalEquityRes = sumStrict([
    b.shareCapital,
    b.retainedEarnings,
    b.otherEquity,
  ]);

  const liabilitiesPlusEquity =
    totalLiabilitiesRes.value !== null && totalEquityRes.value !== null
      ? round2(totalLiabilitiesRes.value + totalEquityRes.value)
      : null;

  // Use granular calculated totals when complete; otherwise fall back ONLY for validation awareness
  const totalDebt =
    b.shortTermBorrowings !== null && b.longTermDebt !== null
      ? round2(b.shortTermBorrowings + b.longTermDebt)
      : null;

  const missingFields = [];
  const errors = [];
  const warnings = [];

  Object.values(THREE_STATEMENT_FIELD_DEFS.balance).forEach((group) => {
    group.forEach((def) => {
      const val = b[def.key];
      if (val === null) {
        missingFields.push(def.label);
      } else if (Number.isNaN(val)) {
        errors.push(`${def.label} is not a valid number.`);
      } else if (!def.allowNegative && val < 0) {
        errors.push(`${def.label} cannot be negative (${formatCr(val)}).`);
      }
    });
  });

  let isBalanced = null;
  let balanceDiff = null;

  if (totalAssetsRes.value !== null && liabilitiesPlusEquity !== null) {
    balanceDiff = round2(totalAssetsRes.value - liabilitiesPlusEquity);
    isBalanced = Math.abs(balanceDiff) <= BALANCE_TOLERANCE;
    if (!isBalanced) {
      errors.push(
        `Balance Sheet out of balance by ₹${formatCr(Math.abs(balanceDiff))} Cr (Assets ${formatCr(totalAssetsRes.value)} vs L+E ${formatCr(liabilitiesPlusEquity)}).`
      );
    }
  } else if (
    b.phase2TotalAssets !== null &&
    b.phase2TotalLiabilities !== null &&
    b.phase2TotalEquity !== null
  ) {
    // Secondary check on legacy Phase 2 summary values if granular items missing
    const legacyDiff = round2(b.phase2TotalAssets - (b.phase2TotalLiabilities + b.phase2TotalEquity));
    balanceDiff = legacyDiff;
    isBalanced = Math.abs(legacyDiff) <= BALANCE_TOLERANCE;
    if (!isBalanced) {
      errors.push(
        `Phase 2 summary balance sheet differs by ₹${formatCr(Math.abs(legacyDiff))} Cr.`
      );
    }
  }

  if (missingFields.length > 0) {
    warnings.push(
      `${missingFields.length} detailed line item(s) missing (${missingFields.slice(0, 4).join(', ')}${missingFields.length > 4 ? '…' : ''}). Edit in the 3-Statement Editor to complete.`
    );
  }

  return {
    lines: {
      cashAndEquivalents: b.cashAndEquivalents,
      accountsReceivable: b.accountsReceivable,
      inventory: b.inventory,
      otherCurrentAssets: b.otherCurrentAssets,
      totalCurrentAssets: currentAssetsRes.value,
      ppe: b.ppe,
      intangibleAssets: b.intangibleAssets,
      otherNonCurrentAssets: b.otherNonCurrentAssets,
      totalNonCurrentAssets: nonCurrentAssetsRes.value,
      totalAssets: totalAssetsRes.value,
      accountsPayable: b.accountsPayable,
      shortTermBorrowings: b.shortTermBorrowings,
      otherCurrentLiabilities: b.otherCurrentLiabilities,
      totalCurrentLiabilities: currentLiabilitiesRes.value,
      longTermDebt: b.longTermDebt,
      otherNonCurrentLiabilities: b.otherNonCurrentLiabilities,
      totalNonCurrentLiabilities: nonCurrentLiabilitiesRes.value,
      totalLiabilities: totalLiabilitiesRes.value,
      shareCapital: b.shareCapital,
      retainedEarnings: b.retainedEarnings,
      otherEquity: b.otherEquity,
      totalEquity: totalEquityRes.value,
      totalLiabilitiesAndEquity: liabilitiesPlusEquity,
      totalDebt,
    },
    legacySummary: {
      totalCurrentAssets: b.phase2TotalCurrentAssets,
      totalCurrentLiabilities: b.phase2TotalCurrentLiabilities,
      totalAssets: b.phase2TotalAssets,
      totalLiabilities: b.phase2TotalLiabilities,
      totalEquity: b.phase2TotalEquity,
      totalDebt: b.phase2TotalDebt,
    },
    isBalanced,
    balanceDiff,
    validation: {
      status:
        errors.length > 0
          ? 'error'
          : missingFields.length > 0 || warnings.length > 0
          ? 'warning'
          : 'valid',
      isComplete: missingFields.length === 0 && errors.length === 0 && isBalanced === true,
      missingFields,
      errors,
      warnings,
    },
  };
}

/**
 * Computes Indirect Cash Flow Statement & reconciles Closing Cash vs Balance Sheet Cash.
 */
export function computeCashFlowStatement(rawCashFlow, incomeResult, balanceResult) {
  const cf = rawCashFlow;
  const missingFields = [];
  const errors = [];
  const warnings = [];

  Object.values(THREE_STATEMENT_FIELD_DEFS.cashFlow).forEach((group) => {
    group.forEach((def) => {
      const val = cf[def.key];
      if (val === null) {
        missingFields.push(def.label);
      } else if (Number.isNaN(val)) {
        errors.push(`${def.label} is not a valid number.`);
      } else if (!def.allowNegative && val < 0) {
        errors.push(`${def.label} should be entered as a non-negative magnitude (${formatCr(val)}).`);
      }
    });
  });

  // Operating Cash Flow (Indirect Method)
  // Taxes Paid is entered as positive outflow and explicitly subtracted
  const ocf =
    cf.profitBeforeTax !== null &&
    cf.depreciation !== null &&
    cf.workingCapitalChanges !== null &&
    cf.taxesPaid !== null &&
    Number.isFinite(cf.profitBeforeTax) &&
    Number.isFinite(cf.depreciation) &&
    Number.isFinite(cf.workingCapitalChanges) &&
    Number.isFinite(cf.taxesPaid)
      ? round2(cf.profitBeforeTax + cf.depreciation + cf.workingCapitalChanges - cf.taxesPaid)
      : null;

  // Investing Cash Flow: CapEx entered as positive outflow, subtracted
  const icf =
    cf.capex !== null &&
    cf.investmentsNet !== null &&
    cf.otherInvesting !== null &&
    Number.isFinite(cf.capex) &&
    Number.isFinite(cf.investmentsNet) &&
    Number.isFinite(cf.otherInvesting)
      ? round2(-cf.capex + cf.investmentsNet + cf.otherInvesting)
      : null;

  // Financing Cash Flow: Debt Repaid & Dividends Paid entered as positive outflows, subtracted
  const fcf =
    cf.borrowingsRaised !== null &&
    cf.debtRepaid !== null &&
    cf.equityIssued !== null &&
    cf.dividendsPaid !== null &&
    Number.isFinite(cf.borrowingsRaised) &&
    Number.isFinite(cf.debtRepaid) &&
    Number.isFinite(cf.equityIssued) &&
    Number.isFinite(cf.dividendsPaid)
      ? round2(cf.borrowingsRaised - cf.debtRepaid + cf.equityIssued - cf.dividendsPaid)
      : null;

  const netChangeInCash =
    ocf !== null && icf !== null && fcf !== null ? round2(ocf + icf + fcf) : null;

  const closingCash =
    cf.openingCash !== null && netChangeInCash !== null
      ? round2(cf.openingCash + netChangeInCash)
      : null;

  // Cross-statement checks!
  const bsCash = balanceResult?.lines?.cashAndEquivalents ?? null;
  let cashDiff = null;
  let isCashReconciled = null;

  if (closingCash !== null && bsCash !== null) {
    cashDiff = round2(closingCash - bsCash);
    isCashReconciled = Math.abs(cashDiff) <= BALANCE_TOLERANCE;
    if (!isCashReconciled) {
      errors.push(
        `Cash Flow Closing Cash (${formatCr(closingCash)}) does not match Balance Sheet Cash (${formatCr(bsCash)}). Variance: ₹${formatCr(Math.abs(cashDiff))} Cr.`
      );
    }
  }

  // Check PBT link to Income Statement
  const isPbt = incomeResult?.lines?.pbt ?? null;
  if (cf.profitBeforeTax !== null && isPbt !== null) {
    const pbtDiff = round2(cf.profitBeforeTax - isPbt);
    if (Math.abs(pbtDiff) > BALANCE_TOLERANCE) {
      warnings.push(
        `Cash Flow PBT (${formatCr(cf.profitBeforeTax)}) differs from Income Statement PBT (${formatCr(isPbt)}) by ₹${formatCr(Math.abs(pbtDiff))} Cr.`
      );
    }
  }

  // Check accrual Tax Expense vs Cash Taxes Paid distinction
  const accrualTax = incomeResult?.lines?.taxExpense ?? null;
  const taxTimingDiff =
    accrualTax !== null && cf.taxesPaid !== null ? round2(accrualTax - cf.taxesPaid) : null;

  if (missingFields.length > 0) {
    warnings.push(
      `${missingFields.length} cash flow line item(s) missing (${missingFields.slice(0, 4).join(', ')}${missingFields.length > 4 ? '…' : ''}). Missing values are not assumed zero.`
    );
  }

  return {
    lines: {
      profitBeforeTax: cf.profitBeforeTax,
      depreciation: cf.depreciation,
      workingCapitalChanges: cf.workingCapitalChanges,
      taxesPaid: cf.taxesPaid,
      ocf,
      capex: cf.capex,
      investmentsNet: cf.investmentsNet,
      otherInvesting: cf.otherInvesting,
      icf,
      borrowingsRaised: cf.borrowingsRaised,
      debtRepaid: cf.debtRepaid,
      equityIssued: cf.equityIssued,
      dividendsPaid: cf.dividendsPaid,
      fcf,
      netChangeInCash,
      openingCash: cf.openingCash,
      closingCash,
    },
    bsCash,
    cashDiff,
    isCashReconciled,
    taxTimingDiff,
    validation: {
      status:
        errors.length > 0
          ? 'error'
          : missingFields.length > 0 || warnings.length > 0
          ? 'warning'
          : 'valid',
      isComplete: missingFields.length === 0 && errors.length === 0 && isCashReconciled !== false,
      missingFields,
      errors,
      warnings,
    },
  };
}

/**
 * Builds the complete Three-Statement bundle for one financial year record.
 */
export function buildThreeStatementModel(fyRecord) {
  const raw = extractRawThreeStatement(fyRecord);
  const income = computeIncomeStatement(raw.income);
  const balance = computeBalanceSheet(raw.balance);
  const cashFlow = computeCashFlowStatement(raw.cashFlow, income, balance);

  const totalErrors =
    income.validation.errors.length +
    balance.validation.errors.length +
    cashFlow.validation.errors.length;
  const totalMissing =
    income.validation.missingFields.length +
    balance.validation.missingFields.length +
    cashFlow.validation.missingFields.length;

  return {
    year: fyRecord?.year || 'Unknown FY',
    source: raw.source,
    hasFullPhase3: raw.hasFullPhase3,
    income,
    balance,
    cashFlow,
    summary: {
      revenue: income.lines.revenue,
      ebitda: income.lines.ebitda ?? income.fallbackEbitda,
      ebit: income.lines.ebit,
      netProfit: income.lines.pat,
      totalAssets: balance.lines.totalAssets ?? balance.legacySummary.totalAssets,
      totalDebt: balance.lines.totalDebt ?? balance.legacySummary.totalDebt,
      operatingCashFlow: cashFlow.lines.ocf,
      totalErrors,
      totalMissing,
      overallStatus:
        totalErrors > 0 ? 'error' : totalMissing > 0 ? 'warning' : 'valid',
    },
  };
}

/**
 * Validates raw form values for the Phase 3 Three-Statement Editor modal.
 */
export function validateThreeStatementEditor(formState, existingYears = [], originalYear = null) {
  const errors = { _general: [], income: {}, balance: {}, cashFlow: {} };
  const yearLabel = String(formState.year || '').trim().replace(/\s+/g, ' ');

  if (!yearLabel) {
    errors._year = 'Financial year label is required (e.g., FY 2025–26).';
  } else {
    const targetNorm = yearLabel.toLowerCase().replace(/[–—-]/g, '-');
    const origNorm = originalYear
      ? String(originalYear).trim().toLowerCase().replace(/[–—-]/g, '-')
      : null;
    const dup = existingYears.some((fy) => {
      const n = String(fy.year || '').trim().toLowerCase().replace(/[–—-]/g, '-');
      return n === targetNorm && n !== origNorm;
    });
    if (dup) {
      errors._year = `Financial year "${yearLabel}" already exists for this company.`;
    }
  }

  const checkField = (section, key, def, val) => {
    const parsed = parseStrictNumber(val);
    if (parsed === null) {
      if (def.required) errors[section][key] = `${def.label} is required.`;
      return null;
    }
    if (Number.isNaN(parsed)) {
      errors[section][key] = 'Must be a valid number.';
      return NaN;
    }
    if (!def.allowNegative && parsed < 0) {
      errors[section][key] = 'Cannot be negative.';
      return parsed;
    }
    return parsed;
  };

  THREE_STATEMENT_FIELD_DEFS.income.forEach((def) => {
    checkField('income', def.key, def, formState.income?.[def.key]);
  });
  Object.values(THREE_STATEMENT_FIELD_DEFS.balance).flat().forEach((def) => {
    checkField('balance', def.key, def, formState.balance?.[def.key]);
  });
  Object.values(THREE_STATEMENT_FIELD_DEFS.cashFlow).flat().forEach((def) => {
    checkField('cashFlow', def.key, def, formState.cashFlow?.[def.key]);
  });

  const errorCount =
    (errors._year ? 1 : 0) +
    Object.keys(errors.income).length +
    Object.keys(errors.balance).length +
    Object.keys(errors.cashFlow).length;

  return { errors, errorCount, isValid: errorCount === 0 };
}

/**
 * Helper to create a blank form object (all '' so missing != 0).
 */
export function createEmptyThreeStatementForm(year = 'FY 2026–27') {
  const blankGroup = (defs) =>
    defs.reduce((acc, d) => {
      acc[d.key] = '';
      return acc;
    }, {});

  return {
    year,
    income: blankGroup(THREE_STATEMENT_FIELD_DEFS.income),
    balance: blankGroup(Object.values(THREE_STATEMENT_FIELD_DEFS.balance).flat()),
    cashFlow: blankGroup(Object.values(THREE_STATEMENT_FIELD_DEFS.cashFlow).flat()),
  };
}
