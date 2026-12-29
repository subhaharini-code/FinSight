// Pure JavaScript Scenario Simulation Engine — FinSight Phase 6
// Zero React dependencies. NEVER mutates original company or stored financial statements.
//
// Accounting Double-Entry Guarantee:
//   Starting from a company's base FY Three-Statement model (A0 = L0 + E0):
//     ΔCash       = ΔPAT + ΔDebt + ΔOpCL − ΔNonCashCA − ΔCapEx
//     ΔAssets     = ΔCash + ΔNonCashCA + ΔCapEx = ΔPAT + ΔDebt + ΔOpCL
//     ΔLiab+Eq    = (ΔDebt + ΔOpCL) + ΔPAT
//   Therefore Total Assets − (Total Liabilities + Equity) stays IDENTICAL to the base record
//   (₹0.00 Cr variance for balanced base records) with ZERO artificial plugs!
//
// Reuses Phase 3 (buildThreeStatementModel), Phase 4 (computeCompanyRatioSeries),
// and Phase 5 (assessCreditRiskForYear) directly.

import { buildThreeStatementModel, extractRawThreeStatement, round2 } from './threeStatements.js';
import { computeCompanyRatioSeries } from './financialRatios.js';
import { assessCreditRiskForYear } from './creditRiskEngine.js';

export const DEFAULT_SCENARIO_INPUTS = {
  revenueGrowthPct: 0,
  cogsShiftPct: 0,
  opexShiftPct: 0,
  financeCostShiftPct: 0,
  debtChangePct: 0,
  currentAssetsChangePct: 0,
  currentLiabilitiesChangePct: 0,
  capexChangePct: 0,
};

export const SCENARIO_PRESETS = {
  base: {
    id: 'base',
    label: 'Base Case',
    description: 'Original stored financial statement figures with zero shocks applied.',
    inputs: { ...DEFAULT_SCENARIO_INPUTS },
  },
  optimistic: {
    id: 'optimistic',
    label: 'Optimistic Case',
    description: 'Strong top-line expansion, cost efficiencies, lower debt & finance charges.',
    inputs: {
      revenueGrowthPct: 12,
      cogsShiftPct: -3,
      opexShiftPct: -2,
      financeCostShiftPct: -10,
      debtChangePct: -10,
      currentAssetsChangePct: 8,
      currentLiabilitiesChangePct: -4,
      capexChangePct: 10,
    },
  },
  pessimistic: {
    id: 'pessimistic',
    label: 'Pessimistic Case',
    description: 'Revenue contraction, input-cost inflation, rate hikes & tighter working capital.',
    inputs: {
      revenueGrowthPct: -14,
      cogsShiftPct: 5,
      opexShiftPct: 4,
      financeCostShiftPct: 24,
      debtChangePct: 18,
      currentAssetsChangePct: -8,
      currentLiabilitiesChangePct: 12,
      capexChangePct: -15,
    },
  },
};

export const SCENARIO_ASSUMPTION_NOTES = [
  'Simulations operate strictly on an immutable deep copy of the selected financial year — stored Phase 2–5 records are never modified.',
  'COGS scales proportionally with Revenue Growth plus the explicit COGS Cost Shift percentage (no double-counting).',
  'Effective tax rate from the base year is applied to positive simulated PBT (clamped cleanly to 0 tax when PBT ≤ 0).',
  'Double-entry reconciliation: Cash absorbs ΔPAT + ΔDebt + ΔOperating CL − ΔNon-cash CA − ΔCapEx; PPE increases by ΔCapEx; Retained Earnings absorbs ΔPAT. Balance Sheet remains identically balanced (₹0.00 Cr variance for balanced base records).',
  'Taxes Paid in Operating Cash Flow adjust by ΔTax Expense, and Working Capital Changes adjust by ΔOperating CL − ΔNon-cash CA, keeping Closing Cash strictly reconciled with Balance Sheet Cash.',
  'Simulations are illustrative educational stress tests, not audited forecasts or lending recommendations.',
];

function num(v, fallback = 0) {
  return v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : fallback;
}

/**
 * Runs a full double-entry financial simulation for one FY record.
 * Never mutates `fyRecord`.
 */
export function runScenarioSimulation({
  fyRecord,
  priorFyRecord = null,
  industry = '',
  inputs = DEFAULT_SCENARIO_INPUTS,
}) {
  if (!fyRecord) return null;

  const safeInputs = { ...DEFAULT_SCENARIO_INPUTS, ...inputs };
  const baseModel = buildThreeStatementModel(fyRecord);
  const priorModel = priorFyRecord ? buildThreeStatementModel(priorFyRecord) : null;

  // Baseline ratio & risk using Phase 4 & 5 engines directly
  const baseRatioSeries = computeCompanyRatioSeries(
    priorModel ? [priorModel, baseModel] : [baseModel],
    { industry }
  );
  const baseRatioBundle = baseRatioSeries.latest;
  const baseRisk = assessCreditRiskForYear(baseRatioBundle);

  // If the base record lacks full Phase 3 statement lines, cannot run consistent 3-statement simulation
  if (!baseModel.hasFullPhase3 || !baseModel.income.validation.isComplete) {
    return {
      supported: false,
      reason: 'Complete all three financial statement sections (Income, Balance Sheet, Cash Flow) for this year to run double-entry simulations.',
      baseModel,
      simulatedModel: null,
      baseRatioBundle,
      simulatedRatioBundle: null,
      baseRisk,
      simulatedRisk: null,
      inputs: safeInputs,
      deltas: null,
    };
  }

  const rawBase = extractRawThreeStatement(fyRecord);
  const bInc = rawBase.income;
  const bBal = rawBase.balance;
  const bCf = rawBase.cashFlow;

  // 1. Income Statement simulation
  const revFactor = 1 + num(safeInputs.revenueGrowthPct) / 100;
  const simRevenue = round2(Math.max(0, num(bInc.revenue) * revFactor));
  const simCogs = round2(Math.max(0, num(bInc.cogs) * revFactor * (1 + num(safeInputs.cogsShiftPct) / 100)));
  const simOtherOpInc = round2(num(bInc.otherOperatingIncome));
  const simOpex = round2(Math.max(0, num(bInc.operatingExpenses) * (1 + num(safeInputs.opexShiftPct) / 100)));
  const simDA = round2(num(bInc.depreciation));
  const simFinance = round2(Math.max(0, num(bInc.financeCosts) * (1 + num(safeInputs.financeCostShiftPct) / 100)));

  const baseGP = num(bInc.revenue) - num(bInc.cogs);
  const baseEBITDA = baseGP + num(bInc.otherOperatingIncome) - num(bInc.operatingExpenses);
  const baseEBIT = baseEBITDA - num(bInc.depreciation);
  const basePBT = baseEBIT - num(bInc.financeCosts);
  const baseTax = num(bInc.taxExpense);
  const basePAT = basePBT - baseTax;

  const baseEffTaxRate = basePBT > 0 ? Math.max(0, Math.min(0.45, baseTax / basePBT)) : 0.25;

  const simGP = simRevenue - simCogs;
  const simEBITDA = simGP + simOtherOpInc - simOpex;
  const simEBIT = simEBITDA - simDA;
  const simPBT = simEBIT - simFinance;
  const simTax = simPBT > 0 ? round2(simPBT * baseEffTaxRate) : 0;
  const simPAT = round2(simPBT - simTax);

  const deltaPBT = round2(simPBT - basePBT);
  const deltaTax = round2(simTax - baseTax);
  const deltaPAT = round2(simPAT - basePAT);

  // 2. Balance Sheet deltas (no double-counting!)
  const caFactor = 1 + num(safeInputs.currentAssetsChangePct) / 100;
  const simAR = round2(Math.max(0, num(bBal.accountsReceivable) * caFactor));
  const simInv = round2(Math.max(0, num(bBal.inventory) * caFactor));
  const simOtherCA = round2(Math.max(0, num(bBal.otherCurrentAssets) * caFactor));
  const deltaNonCashCA = round2(
    simAR - num(bBal.accountsReceivable) + (simInv - num(bBal.inventory)) + (simOtherCA - num(bBal.otherCurrentAssets))
  );

  const clFactor = 1 + num(safeInputs.currentLiabilitiesChangePct) / 100;
  const simAP = round2(Math.max(0, num(bBal.accountsPayable) * clFactor));
  const simOtherCL = round2(Math.max(0, num(bBal.otherCurrentLiabilities) * clFactor));
  const deltaOpCL = round2(simAP - num(bBal.accountsPayable) + (simOtherCL - num(bBal.otherCurrentLiabilities)));

  const debtFactor = 1 + num(safeInputs.debtChangePct) / 100;
  const simSTDebt = round2(Math.max(0, num(bBal.shortTermBorrowings) * debtFactor));
  const simLTDebt = round2(Math.max(0, num(bBal.longTermDebt) * debtFactor));
  const deltaDebt = round2(
    simSTDebt - num(bBal.shortTermBorrowings) + (simLTDebt - num(bBal.longTermDebt))
  );

  const capexFactor = 1 + num(safeInputs.capexChangePct) / 100;
  const simCapex = round2(Math.max(0, num(bCf.capex) * capexFactor));
  const deltaCapex = round2(simCapex - num(bCf.capex));

  const simPPE = round2(Math.max(0, num(bBal.ppe) + deltaCapex));
  const actualDeltaPPE = round2(simPPE - num(bBal.ppe));

  // Double-entry cash bridge!
  const simCash = round2(num(bBal.cashAndEquivalents) + deltaPAT + deltaDebt + deltaOpCL - deltaNonCashCA - actualDeltaPPE);
  const simRetainedEarnings = round2(num(bBal.retainedEarnings) + deltaPAT);

  // 3. Reconciled Indirect Cash Flow Statement
  const simWorkingCapital = round2(num(bCf.workingCapitalChanges) + deltaOpCL - deltaNonCashCA);
  const simTaxesPaid = round2(Math.max(0, num(bCf.taxesPaid) + deltaTax));
  const actualTaxPaidDelta = round2(simTaxesPaid - num(bCf.taxesPaid));
  // Preserve exact reconciliation even if tax paid clamped at 0 during loss scenario
  const wcWithTaxClamp = round2(simWorkingCapital - (deltaTax - actualTaxPaidDelta));

  const simBorrowingsRaised = round2(num(bCf.borrowingsRaised) + (deltaDebt > 0 ? deltaDebt : 0));
  const simDebtRepaid = round2(num(bCf.debtRepaid) + (deltaDebt < 0 ? Math.abs(deltaDebt) : 0));

  const simulatedFyRecord = {
    year: `${fyRecord.year} (Simulated)`,
    threeStatements: {
      source: 'simulated',
      income: {
        revenue: simRevenue,
        cogs: simCogs,
        otherOperatingIncome: simOtherOpInc,
        operatingExpenses: simOpex,
        depreciation: simDA,
        financeCosts: simFinance,
        taxExpense: simTax,
      },
      balance: {
        cashAndEquivalents: simCash,
        accountsReceivable: simAR,
        inventory: simInv,
        otherCurrentAssets: simOtherCA,
        ppe: simPPE,
        intangibleAssets: num(bBal.intangibleAssets),
        otherNonCurrentAssets: num(bBal.otherNonCurrentAssets),
        accountsPayable: simAP,
        shortTermBorrowings: simSTDebt,
        otherCurrentLiabilities: simOtherCL,
        longTermDebt: simLTDebt,
        otherNonCurrentLiabilities: num(bBal.otherNonCurrentLiabilities),
        shareCapital: num(bBal.shareCapital),
        retainedEarnings: simRetainedEarnings,
        otherEquity: num(bBal.otherEquity),
      },
      cashFlow: {
        profitBeforeTax: round2(num(bCf.profitBeforeTax) + deltaPBT),
        depreciation: simDA,
        workingCapitalChanges: wcWithTaxClamp,
        taxesPaid: simTaxesPaid,
        capex: simCapex,
        investmentsNet: num(bCf.investmentsNet),
        otherInvesting: num(bCf.otherInvesting),
        borrowingsRaised: simBorrowingsRaised,
        debtRepaid: simDebtRepaid,
        equityIssued: num(bCf.equityIssued),
        dividendsPaid: num(bCf.dividendsPaid),
        openingCash: num(bCf.openingCash),
      },
    },
  };

  // Feed simulated record directly through Phases 3, 4, and 5!
  const simulatedModel = buildThreeStatementModel(simulatedFyRecord);
  const simRatioSeries = computeCompanyRatioSeries(
    priorModel ? [priorModel, simulatedModel] : [simulatedModel],
    { industry }
  );
  const simulatedRatioBundle = simRatioSeries.latest;
  const simulatedRisk = assessCreditRiskForYear(simulatedRatioBundle);

  const delta = (a, b) => (a !== null && b !== null ? round2(a - b) : null);

  return {
    supported: true,
    inputs: safeInputs,
    baseModel,
    simulatedModel,
    baseRatioBundle,
    simulatedRatioBundle,
    baseRisk,
    simulatedRisk,
    negativeCashWarning: simCash < 0,
    deltas: {
      revenue: delta(simulatedModel.income.lines.revenue, baseModel.income.lines.revenue),
      ebitda: delta(simulatedModel.income.lines.ebitda, baseModel.income.lines.ebitda),
      ebit: delta(simulatedModel.income.lines.ebit, baseModel.income.lines.ebit),
      pat: delta(simulatedModel.income.lines.pat, baseModel.income.lines.pat),
      totalAssets: delta(simulatedModel.balance.lines.totalAssets, baseModel.balance.lines.totalAssets),
      totalDebt: delta(simulatedModel.balance.lines.totalDebt, baseModel.balance.lines.totalDebt),
      ocf: delta(simulatedModel.cashFlow.lines.ocf, baseModel.cashFlow.lines.ocf),
      closingCash: delta(simulatedModel.cashFlow.lines.closingCash, baseModel.cashFlow.lines.closingCash),
      riskScore:
        simulatedRisk.overallScore !== null && baseRisk.overallScore !== null
          ? simulatedRisk.overallScore - baseRisk.overallScore
          : null,
      classificationChanged:
        simulatedRisk.classification?.id !== baseRisk.classification?.id,
    },
  };
}
