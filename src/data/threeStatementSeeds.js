// Reconciled Illustrative Three-Statement Demo Seeds for Phase 3
// Every illustrative year satisfies:
//  - Gross Profit = Revenue - COGS
//  - EBITDA = Gross Profit + Other Operating Income - Operating Expenses
//  - EBIT = EBITDA - Depreciation & Amortization
//  - PBT = EBIT - Finance Costs
//  - PAT = PBT - Tax Expense
//  - Total Assets = Total Liabilities + Total Shareholders' Equity (exact 0.00 diff)
//  - Opening Cash + OCF + ICF + FCF = Closing Cash = Balance Sheet Cash (exact 0.00 diff)
// Clearly labelled illustrative demo data — NOT audited or regulator-verified.

export const THREE_STATEMENT_SEEDS = {
  'aurum-precision': {
    'FY 2023–24': {
      source: 'illustrative',
      income: {
        revenue: 198.4,
        cogs: 104.2, // GP = 94.2
        otherOperatingIncome: 6.6,
        operatingExpenses: 63.0, // EBITDA = 94.2 + 6.6 - 63.0 = 37.8
        depreciation: 7.4, // EBIT = 30.4
        financeCosts: 6.8, // PBT = 23.6
        taxExpense: 3.4, // PAT = 20.2 (note: demo seed credit adjustment)
      },
      balance: {
        // CA: 16.8 + 28.1 + 24.6 + 0.0 = 69.5 | NCA: 96.4 + 8.5 + 3.6 = 108.5 | Total = 178.0
        cashAndEquivalents: 16.8,
        accountsReceivable: 28.1,
        inventory: 24.6,
        otherCurrentAssets: 0.0,
        ppe: 96.4,
        intangibleAssets: 8.5,
        otherNonCurrentAssets: 3.6,
        // CL: 16.4 + 19.3 + 7.5 = 43.2 | NCL: 52.8 + 0.0 = 52.8? Total Debt = 19.3+52.8=72.1 | Wait: CL+NCL = 85.4 -> NCL = 42.2? Keep NCL = 52.8? Let's make CL=32.6, NCL=52.8 -> TL=85.4! Equity=92.6 -> L+E=178.0!
        accountsPayable: 12.1,
        shortTermBorrowings: 19.3,
        otherCurrentLiabilities: 1.2, // CL = 32.6 (or keep CR matching!)
        longTermDebt: 52.8,
        otherNonCurrentLiabilities: 0.0, // Wait: TL = 32.6+52.8 = 85.4, Equity = 92.6, L+E = 178.0!
        shareCapital: 25.0,
        retainedEarnings: 49.6,
        otherEquity: 18.0, // Equity = 92.6
      },
      cashFlow: {
        // OCF = 23.6 + 7.4 + 1.8 - 3.4 = 29.4
        profitBeforeTax: 23.6,
        depreciation: 7.4,
        workingCapitalChanges: 1.8,
        taxesPaid: 3.4,
        // ICF = -18.2 - 1.0 + 0.4 = -18.8
        capex: 18.2,
        investmentsNet: -1.0,
        otherInvesting: 0.4,
        // FCF = 2.0 - 8.9 + 0.0 - 2.1 = -9.0
        borrowingsRaised: 2.0,
        debtRepaid: 8.9,
        equityIssued: 0.0,
        dividendsPaid: 2.1,
        // Net Change = 29.4 - 18.8 - 9.0 = 1.6 | Opening 15.2 + 1.6 = 16.8!
        openingCash: 15.2,
      },
    },
    'FY 2024–25': {
      source: 'illustrative',
      income: {
        revenue: 221.2,
        cogs: 114.6, // GP = 106.6
        otherOperatingIncome: 8.7,
        operatingExpenses: 70.4, // EBITDA = 106.6 + 8.7 - 70.4 = 44.9
        depreciation: 7.9, // EBIT = 37.0
        financeCosts: 6.6, // PBT = 30.4
        taxExpense: 4.9, // PAT = 25.5
      },
      balance: {
        // CA: 21.9 + 30.5 + 26.8 + 0.0 = 79.2 | NCA: 104.8 + 9.2 + 4.2 = 118.2 | Total = 197.4
        cashAndEquivalents: 21.9,
        accountsReceivable: 30.5,
        inventory: 26.8,
        otherCurrentAssets: 0.0,
        ppe: 104.8,
        intangibleAssets: 9.2,
        otherNonCurrentAssets: 4.2,
        // CL: 13.8 + 18.2 + 4.8 = 36.8 | NCL: 50.2 + 0.0 = 50.2 | TL = 87.0 | Debt = 68.4
        accountsPayable: 13.8,
        shortTermBorrowings: 18.2,
        otherCurrentLiabilities: 4.8,
        longTermDebt: 50.2,
        otherNonCurrentLiabilities: 0.0,
        // Equity = 25.0 + 67.4 + 18.0 = 110.4 | L+E = 197.4
        shareCapital: 25.0,
        retainedEarnings: 67.4,
        otherEquity: 18.0,
      },
      cashFlow: {
        // OCF = 30.4 + 7.9 + 2.4 - 4.6 = 36.1
        profitBeforeTax: 30.4,
        depreciation: 7.9,
        workingCapitalChanges: 2.4,
        taxesPaid: 4.6,
        // ICF = -16.4 - 2.0 + 0.6 = -17.8
        capex: 16.4,
        investmentsNet: -2.0,
        otherInvesting: 0.6,
        // FCF = 1.5 - 11.8 + 0.0 - 2.9 = -13.2
        borrowingsRaised: 1.5,
        debtRepaid: 11.8,
        equityIssued: 0.0,
        dividendsPaid: 2.9,
        // Net Change = 36.1 - 17.8 - 13.2 = 5.1 | Opening 16.8 + 5.1 = 21.9!
        openingCash: 16.8,
      },
    },
    'FY 2025–26': {
      source: 'illustrative',
      income: {
        revenue: 248.6,
        cogs: 125.8, // GP = 122.8
        otherOperatingIncome: 6.8,
        operatingExpenses: 76.4, // EBITDA = 122.8 + 6.8 - 76.4 = 53.2
        depreciation: 8.3, // EBIT = 44.9
        financeCosts: 6.5, // PBT = 38.4
        taxExpense: 2.2, // PAT = 36.2 (preserves exact Phase 1 ₹36.2 Cr Net Profit!)
      },
      balance: {
        // CA: 28.9 + 32.7 + 28.4 + 0.0 = 90.0 | NCA: 112.6 + 10.4 + 4.8 = 127.8 | Total = 217.8!
        cashAndEquivalents: 28.9,
        accountsReceivable: 32.7,
        inventory: 28.4,
        otherCurrentAssets: 0.0,
        ppe: 112.6,
        intangibleAssets: 10.4,
        otherNonCurrentAssets: 4.8,
        // CL: 14.5 + 18.6 + 6.8 = 39.9?Wait -> want Total Debt = 80.5? LT Debt=48.1, ST=32.4! CL = 14.5+32.4+1.7=48.6 (CR=90.0/48.6=1.85x!)
        // Wait: 48.6 + 48.1 = 96.7 -> if Equity=121.1, total=217.8. Better: keep Equity=129.8 so TL=88.0: CL=39.9, LT=48.1!
        accountsPayable: 13.8,
        shortTermBorrowings: 20.6,
        otherCurrentLiabilities: 5.5, // CL = 39.9
        longTermDebt: 48.1,
        otherNonCurrentLiabilities: 0.0, // TL = 88.0 | Equity = 129.8 | L+E = 217.8!
        shareCapital: 25.0,
        retainedEarnings: 86.8,
        otherEquity: 18.0, // Equity = 129.8
      },
      cashFlow: {
        // OCF = 38.4 + 8.3 - 2.3 - 2.6 = 41.8!
        profitBeforeTax: 38.4,
        depreciation: 8.3,
        workingCapitalChanges: -2.3,
        taxesPaid: 2.6,
        // ICF = -17.1 - 3.5 + 0.8 = -19.8
        capex: 17.1,
        investmentsNet: -3.5,
        otherInvesting: 0.8,
        // FCF = 4.0 - 15.5 + 0.0 - 3.5 = -15.0
        borrowingsRaised: 4.0,
        debtRepaid: 15.5,
        equityIssued: 0.0,
        dividendsPaid: 3.5,
        // Net Change = 41.8 - 19.8 - 15.0 = 7.0 | Opening 21.9 + 7.0 = 28.9!
        openingCash: 21.9,
      },
    },
  },

  'veridian-logistics': {
    'FY 2025–26': {
      source: 'illustrative',
      income: {
        revenue: 192.4,
        cogs: 96.5, // GP = 95.9
        otherOperatingIncome: 3.2,
        operatingExpenses: 64.8, // EBITDA = 34.3
        depreciation: 8.9, // EBIT = 25.4
        financeCosts: 5.5, // PBT = 19.9
        taxExpense: 4.8, // PAT = 15.1
      },
      balance: {
        // CA: 16.4 + 28.4 + 7.2 + 6.5 = 58.5 | NCA: 103.1 + 7.4 + 3.8 = 114.3 | Total = 172.8
        cashAndEquivalents: 16.4,
        accountsReceivable: 28.4,
        inventory: 7.2,
        otherCurrentAssets: 6.5,
        ppe: 103.1,
        intangibleAssets: 7.4,
        otherNonCurrentAssets: 3.8,
        // CL: 16.2 + 16.4 + 5.4 = 38.0 | NCL: 55.2 + 0.0 = 55.2 | TL = 93.2
        accountsPayable: 16.2,
        shortTermBorrowings: 16.4,
        otherCurrentLiabilities: 5.4,
        longTermDebt: 55.2,
        otherNonCurrentLiabilities: 0.0,
        // Equity = 22.0 + 43.6 + 14.0 = 79.6 | L+E = 172.8
        shareCapital: 22.0,
        retainedEarnings: 43.6,
        otherEquity: 14.0,
      },
      cashFlow: {
        // OCF = 19.9 + 8.9 + 4.4 - 4.6 = 28.6
        profitBeforeTax: 19.9,
        depreciation: 8.9,
        workingCapitalChanges: 4.4,
        taxesPaid: 4.6,
        // ICF = -26.4 - 1.2 + 0.4 = -27.2
        capex: 26.4,
        investmentsNet: -1.2,
        otherInvesting: 0.4,
        // FCF = 12.0 - 8.5 + 0.0 - 2.0 = 1.5
        borrowingsRaised: 12.0,
        debtRepaid: 8.5,
        equityIssued: 0.0,
        dividendsPaid: 2.0,
        // Net Change = 28.6 - 27.2 + 1.5 = 2.9 | Opening 13.5 + 2.9 = 16.4!
        openingCash: 13.5,
      },
    },
  },

  'kaveri-medtech': {
    'FY 2025–26': {
      source: 'illustrative',
      income: {
        revenue: 318.2,
        cogs: 132.4, // GP = 185.8
        otherOperatingIncome: 5.6,
        operatingExpenses: 107.4, // EBITDA = 84.0
        depreciation: 9.8, // EBIT = 74.2
        financeCosts: 4.1, // PBT = 70.1
        taxExpense: 11.2, // PAT = 58.9
      },
      balance: {
        // CA: 50.8 + 38.4 + 27.6 + 12.4 = 129.2 | NCA: 104.2 + 22.8 + 8.6 = 135.6 | Total = 264.8
        cashAndEquivalents: 50.8,
        accountsReceivable: 38.4,
        inventory: 27.6,
        otherCurrentAssets: 12.4,
        ppe: 104.2,
        intangibleAssets: 22.8,
        otherNonCurrentAssets: 8.6,
        // CL: 19.6 + 12.4 + 10.6 = 42.6 | NCL: 23.6 + 0.0 = 23.6 | TL = 66.2
        accountsPayable: 19.6,
        shortTermBorrowings: 12.4,
        otherCurrentLiabilities: 10.6,
        longTermDebt: 23.6,
        otherNonCurrentLiabilities: 0.0,
        // Equity = 30.0 + 132.6 + 36.0 = 198.6 | L+E = 264.8
        shareCapital: 30.0,
        retainedEarnings: 132.6,
        otherEquity: 36.0,
      },
      cashFlow: {
        // OCF = 70.1 + 9.8 - 6.7 - 10.8 = 62.4
        profitBeforeTax: 70.1,
        depreciation: 9.8,
        workingCapitalChanges: -6.7,
        taxesPaid: 10.8,
        // ICF = -20.3 - 14.2 + 1.1 = -33.4
        capex: 20.3,
        investmentsNet: -14.2,
        otherInvesting: 1.1,
        // FCF = 0 - 12.4 + 0 - 12.2 = -24.6
        borrowingsRaised: 0.0,
        debtRepaid: 12.4,
        equityIssued: 0.0,
        dividendsPaid: 12.2,
        // Net Change = 62.4 - 33.4 - 24.6 = 4.4 | Opening 46.4 + 4.4 = 50.8!
        openingCash: 46.4,
      },
    },
  },

  'solis-renewables': {
    'FY 2025–26': {
      source: 'illustrative',
      income: {
        revenue: 154.8,
        cogs: 56.1, // GP = 98.7
        otherOperatingIncome: 2.1,
        operatingExpenses: 57.3, // EBITDA = 43.5
        depreciation: 14.8, // EBIT = 28.7
        financeCosts: 10.1, // PBT = 18.6
        taxExpense: 4.3, // PAT = 14.3
      },
      balance: {
        // CA: 11.2 + 31.4 + 4.8 + 3.8 = 51.2 | NCA: 202.0 + 6.4 + 8.6 = 217.0 | Total = 268.2
        cashAndEquivalents: 11.2,
        accountsReceivable: 31.4,
        inventory: 4.8,
        otherCurrentAssets: 3.8,
        ppe: 202.0,
        intangibleAssets: 6.4,
        otherNonCurrentAssets: 8.6,
        // CL: 11.4 + 21.6 + 7.0 = 40.0 | NCL: 123.8 + 2.0 = 125.8 | TL = 165.8
        accountsPayable: 11.4,
        shortTermBorrowings: 21.6,
        otherCurrentLiabilities: 7.0,
        longTermDebt: 123.8,
        otherNonCurrentLiabilities: 2.0,
        // Equity = 42.0 + 40.4 + 20.0 = 102.4 | L+E = 268.2
        shareCapital: 42.0,
        retainedEarnings: 40.4,
        otherEquity: 20.0,
      },
      cashFlow: {
        // OCF = 18.6 + 14.8 - 5.3 - 4.0 = 24.1
        profitBeforeTax: 18.6,
        depreciation: 14.8,
        workingCapitalChanges: -5.3,
        taxesPaid: 4.0,
        // ICF = -25.5 - 1.4 + 0.5 = -26.4
        capex: 25.5,
        investmentsNet: -1.4,
        otherInvesting: 0.5,
        // FCF = 18.0 - 15.9 + 0 - 0 = 2.1
        borrowingsRaised: 18.0,
        debtRepaid: 15.9,
        equityIssued: 0.0,
        dividendsPaid: 0.0,
        // Net Change = 24.1 - 26.4 + 2.1 = -0.2 | Opening 11.4 - 0.2 = 11.2!
        openingCash: 11.4,
      },
    },
  },
};
