// Three Financial Statement DTO <-> Frontend Model Mappers (Phase 8C.5)
// Matches backend `backend/app/schemas/statements.py` exactly.
//
// DECIMAL PRECISION GUARANTEE:
// - Never uses parseFloat() for financial values.
// - Strictly preserves SQL NULL (null) distinctly from actual zero ("0.0000").
// - Uses BigInt-scaled fixed-point decimal arithmetic only where combining fields
//   (folding frontend intangibleAssets into backend other_non_current_assets).

import { toDecimalStringOrNull } from './decimalUtils.js';

const SCALE = 4;
const SCALE_FACTOR = 10000n;

function toScaledBigInt(value) {
  const str = toDecimalStringOrNull(value, SCALE);
  if (str === null) return null;
  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [intPart, fracRaw = ''] = unsigned.split('.');
  const fracPart = fracRaw.padEnd(SCALE, '0').slice(0, SCALE);
  const absScaled = BigInt(intPart) * SCALE_FACTOR + BigInt(fracPart);
  return negative ? -absScaled : absScaled;
}

function fromScaledBigInt(scaled) {
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const intPart = abs / SCALE_FACTOR;
  const fracPart = String(abs % SCALE_FACTOR).padStart(SCALE, '0');
  return `${negative ? '-' : ''}${intPart}.${fracPart}`;
}

/**
 * Exact BigInt-scaled addition for two nullable decimal values (4 decimal places).
 * Returns null if both are null; otherwise adds non-null value(s) without float drift.
 */
export function addDecimalStrings(a, b) {
  const sa = toScaledBigInt(a);
  const sb = toScaledBigInt(b);
  if (sa === null && sb === null) return null;
  return fromScaledBigInt((sa ?? 0n) + (sb ?? 0n));
}

function preserveOrNull(value) {
  if (value === undefined || value === null || value === '') return null;
  return toDecimalStringOrNull(value, SCALE);
}

// ---------------------------------------------------------------------------
// 1. Income Statement
// ---------------------------------------------------------------------------

export function fromBackendIncomeDto(dto) {
  if (!dto || typeof dto !== 'object') return null;
  return {
    revenue: preserveOrNull(dto.revenue),
    cogs: preserveOrNull(dto.cogs),
    otherOperatingIncome: preserveOrNull(dto.other_operating_income),
    operatingExpenses: preserveOrNull(dto.operating_expenses),
    depreciation: preserveOrNull(dto.depreciation_amortization),
    financeCosts: preserveOrNull(dto.finance_costs),
    taxExpense: preserveOrNull(dto.tax_expense),
  };
}

export function toBackendIncomePayload(income = {}) {
  return {
    revenue: preserveOrNull(income.revenue),
    cogs: preserveOrNull(income.cogs),
    other_operating_income: preserveOrNull(income.otherOperatingIncome ?? income.other_operating_income),
    operating_expenses: preserveOrNull(income.operatingExpenses ?? income.operating_expenses),
    depreciation_amortization: preserveOrNull(income.depreciation ?? income.depreciation_amortization),
    finance_costs: preserveOrNull(income.financeCosts ?? income.finance_costs),
    tax_expense: preserveOrNull(income.taxExpense ?? income.tax_expense),
  };
}

// ---------------------------------------------------------------------------
// 2. Balance Sheet
// ---------------------------------------------------------------------------

export function fromBackendBalanceDto(dto) {
  if (!dto || typeof dto !== 'object') return null;
  // Note: Phase 8A `balance_sheets` has no separate `intangible_assets` column —
  // intangibles are stored within `other_non_current_assets` on PostgreSQL.
  // When `other_non_current_assets` is present (non-null), mark `intangibleAssets` as
  // explicit "0.0000" solely so existing Phase 3–7 UI totals match backend exact sums
  // without breaking `sumStrict`. Missing `other_non_current_assets` stays null!
  const otherNca = preserveOrNull(dto.other_non_current_assets);
  return {
    cashAndEquivalents: preserveOrNull(dto.cash_and_equivalents),
    accountsReceivable: preserveOrNull(dto.accounts_receivable),
    inventory: preserveOrNull(dto.inventory),
    otherCurrentAssets: preserveOrNull(dto.other_current_assets),
    ppe: preserveOrNull(dto.property_plant_equipment),
    intangibleAssets: otherNca !== null ? '0.0000' : null,
    otherNonCurrentAssets: otherNca,
    accountsPayable: preserveOrNull(dto.accounts_payable),
    shortTermBorrowings: preserveOrNull(dto.short_term_debt),
    otherCurrentLiabilities: preserveOrNull(dto.other_current_liabilities),
    longTermDebt: preserveOrNull(dto.long_term_debt),
    otherNonCurrentLiabilities: preserveOrNull(dto.other_non_current_liabilities),
    shareCapital: preserveOrNull(dto.share_capital),
    retainedEarnings: preserveOrNull(dto.retained_earnings),
    otherEquity: preserveOrNull(dto.other_equity),
  };
}

export function toBackendBalancePayload(balance = {}) {
  const otherNcaRaw = balance.otherNonCurrentAssets ?? balance.other_non_current_assets;
  const intangRaw = balance.intangibleAssets ?? balance.intangible_assets;
  const combinedOtherNca = addDecimalStrings(otherNcaRaw, intangRaw);

  return {
    cash_and_equivalents: preserveOrNull(balance.cashAndEquivalents ?? balance.cash_and_equivalents),
    accounts_receivable: preserveOrNull(balance.accountsReceivable ?? balance.accounts_receivable),
    inventory: preserveOrNull(balance.inventory),
    other_current_assets: preserveOrNull(balance.otherCurrentAssets ?? balance.other_current_assets),
    property_plant_equipment: preserveOrNull(balance.ppe ?? balance.property_plant_equipment),
    other_non_current_assets: combinedOtherNca,
    accounts_payable: preserveOrNull(balance.accountsPayable ?? balance.accounts_payable),
    short_term_debt: preserveOrNull(balance.shortTermBorrowings ?? balance.short_term_debt),
    other_current_liabilities: preserveOrNull(balance.otherCurrentLiabilities ?? balance.other_current_liabilities),
    long_term_debt: preserveOrNull(balance.longTermDebt ?? balance.long_term_debt),
    other_non_current_liabilities: preserveOrNull(balance.otherNonCurrentLiabilities ?? balance.other_non_current_liabilities),
    share_capital: preserveOrNull(balance.shareCapital ?? balance.share_capital),
    retained_earnings: preserveOrNull(balance.retainedEarnings ?? balance.retained_earnings),
    other_equity: preserveOrNull(balance.otherEquity ?? balance.other_equity),
  };
}

// ---------------------------------------------------------------------------
// 3. Cash Flow Statement (Indirect Method)
// ---------------------------------------------------------------------------

export function fromBackendCashFlowDto(dto) {
  if (!dto || typeof dto !== 'object') return null;
  return {
    profitBeforeTax: preserveOrNull(dto.pbt),
    depreciation: preserveOrNull(dto.depreciation_amortization),
    workingCapitalChanges: preserveOrNull(dto.working_capital_changes),
    taxesPaid: preserveOrNull(dto.taxes_paid),
    capex: preserveOrNull(dto.capex),
    investmentsNet: preserveOrNull(dto.net_investments),
    otherInvesting: preserveOrNull(dto.other_investing),
    borrowingsRaised: preserveOrNull(dto.borrowings_raised),
    debtRepaid: preserveOrNull(dto.debt_repaid),
    equityIssued: preserveOrNull(dto.equity_issued),
    dividendsPaid: preserveOrNull(dto.dividends),
    openingCash: preserveOrNull(dto.opening_cash),
    closingCashReported: preserveOrNull(dto.closing_cash),
  };
}

export function toBackendCashFlowPayload(cashFlow = {}) {
  return {
    pbt: preserveOrNull(cashFlow.profitBeforeTax ?? cashFlow.pbt),
    depreciation_amortization: preserveOrNull(cashFlow.depreciation ?? cashFlow.depreciation_amortization),
    working_capital_changes: preserveOrNull(cashFlow.workingCapitalChanges ?? cashFlow.working_capital_changes),
    taxes_paid: preserveOrNull(cashFlow.taxesPaid ?? cashFlow.taxes_paid),
    capex: preserveOrNull(cashFlow.capex),
    net_investments: preserveOrNull(cashFlow.investmentsNet ?? cashFlow.net_investments),
    other_investing: preserveOrNull(cashFlow.otherInvesting ?? cashFlow.other_investing),
    borrowings_raised: preserveOrNull(cashFlow.borrowingsRaised ?? cashFlow.borrowings_raised),
    debt_repaid: preserveOrNull(cashFlow.debtRepaid ?? cashFlow.debt_repaid),
    equity_issued: preserveOrNull(cashFlow.equityIssued ?? cashFlow.equity_issued),
    dividends: preserveOrNull(cashFlow.dividendsPaid ?? cashFlow.dividends),
    opening_cash: preserveOrNull(cashFlow.openingCash ?? cashFlow.opening_cash),
    closing_cash: preserveOrNull(cashFlow.closingCashReported ?? cashFlow.closing_cash),
  };
}

const EMPTY_INCOME = {
  revenue: null,
  cogs: null,
  otherOperatingIncome: null,
  operatingExpenses: null,
  depreciation: null,
  financeCosts: null,
  taxExpense: null,
};

const EMPTY_BALANCE = {
  cashAndEquivalents: null,
  accountsReceivable: null,
  inventory: null,
  otherCurrentAssets: null,
  ppe: null,
  intangibleAssets: null,
  otherNonCurrentAssets: null,
  accountsPayable: null,
  shortTermBorrowings: null,
  otherCurrentLiabilities: null,
  longTermDebt: null,
  otherNonCurrentLiabilities: null,
  shareCapital: null,
  retainedEarnings: null,
  otherEquity: null,
};

const EMPTY_CASH_FLOW = {
  profitBeforeTax: null,
  depreciation: null,
  workingCapitalChanges: null,
  taxesPaid: null,
  capex: null,
  investmentsNet: null,
  otherInvesting: null,
  borrowingsRaised: null,
  debtRepaid: null,
  equityIssued: null,
  dividendsPaid: null,
  openingCash: null,
};

/**
 * Assembles a hydratable Phase 3 financial-year record strictly from fetched backend DTOs.
 * Returns null if NONE of the three statements exist in PostgreSQL (never fabricates empty 0s!).
 */
export function assembleBackendFyRecord({
  financialYear,
  incomeDto = null,
  balanceDto = null,
  cashFlowDto = null,
}) {
  if (!financialYear || (!incomeDto && !balanceDto && !cashFlowDto)) {
    return null;
  }

  const income = fromBackendIncomeDto(incomeDto) || { ...EMPTY_INCOME };
  const balance = fromBackendBalanceDto(balanceDto) || { ...EMPTY_BALANCE };
  const cashFlow = fromBackendCashFlowDto(cashFlowDto) || { ...EMPTY_CASH_FLOW };

  const numOrNull = (val) => {
    const s = preserveOrNull(val);
    return s === null ? null : Number(s);
  };

  return {
    id: String(financialYear.id),
    backendId: financialYear.id,
    year: financialYear.fiscalYear || financialYear.fiscal_year || financialYear.year,
    fiscalYear: financialYear.fiscalYear || financialYear.fiscal_year || financialYear.year,
    startDate: financialYear.startDate ?? financialYear.start_date ?? null,
    endDate: financialYear.endDate ?? financialYear.end_date ?? null,
    currency: financialYear.currency || 'INR_CR',
    persistenceMode: 'backend',
    // Summary keys fed to legacy helpers strictly from server computed values (null stays null!)
    revenue: numOrNull(income.revenue),
    cogs: numOrNull(income.cogs),
    operatingExpenses: numOrNull(income.operatingExpenses),
    ebitda: numOrNull(incomeDto?.computed?.ebitda),
    depreciation: numOrNull(income.depreciation),
    interestExpense: numOrNull(income.financeCosts),
    taxExpense: numOrNull(income.taxExpense),
    totalAssets: numOrNull(balanceDto?.computed?.total_assets),
    totalLiabilities: numOrNull(balanceDto?.computed?.total_liabilities),
    shareholdersEquity: numOrNull(balanceDto?.computed?.total_equity),
    currentAssets: numOrNull(balanceDto?.computed?.total_current_assets),
    currentLiabilities: numOrNull(balanceDto?.computed?.total_current_liabilities),
    totalDebt: numOrNull(balanceDto?.computed?.total_debt),
    cashAndEquivalents: numOrNull(balance.cashAndEquivalents),
    threeStatements: {
      source: 'backend-postgresql',
      hasIncome: Boolean(incomeDto),
      hasBalance: Boolean(balanceDto),
      hasCashFlow: Boolean(cashFlowDto),
      income,
      balance,
      cashFlow,
    },
  };
}
