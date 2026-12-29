// Dual-Mode Three Financial Statements Repository (Phase 8C.5)
//  - mode: 'authenticated' -> FastAPI + PostgreSQL via statementApi (JWT enforced by apiClient)
//  - mode: 'demo'          -> Existing Phase 3 localStorage functions (zero backend calls)
//
// Strictly treats HTTP 404 as "statement not yet saved" (returns null), while propagating
// 401, 500, and network failures honestly (NEVER silently falls back to demo data).

import { statementApi as defaultStatementApi } from './statementApi.js';
import {
  toBackendBalancePayload,
  toBackendCashFlowPayload,
  toBackendIncomePayload,
} from './statementMapper.js';
import {
  loadCompanies,
  saveCompanies,
  upsertThreeStatementRecord,
} from './companyRepository.js';

async function getOptionalOrNull(promise) {
  try {
    return await promise;
  } catch (err) {
    if (err && err.status === 404) return null;
    throw err;
  }
}

export function createStatementRepository({
  mode = 'demo',
  api = defaultStatementApi,
  userId = null,
} = {}) {
  if (mode === 'authenticated') {
    if (userId === null || userId === undefined) {
      throw new Error('userId is required for authenticated statement repository mode.');
    }

    return {
      mode: 'authenticated',
      userId,

      async fetchAllForYear(companyId, financialYearId, options = {}) {
        const [incomeDto, balanceDto, cashFlowDto] = await Promise.all([
          getOptionalOrNull(api.getIncomeStatement(companyId, financialYearId, options)),
          getOptionalOrNull(api.getBalanceSheet(companyId, financialYearId, options)),
          getOptionalOrNull(api.getCashFlowStatement(companyId, financialYearId, options)),
        ]);
        return { incomeDto, balanceDto, cashFlowDto };
      },

      upsertIncome(companyId, financialYearId, income, options = {}) {
        return api.upsertIncomeStatement(
          companyId,
          financialYearId,
          toBackendIncomePayload(income),
          options
        );
      },

      upsertBalance(companyId, financialYearId, balance, options = {}) {
        return api.upsertBalanceSheet(
          companyId,
          financialYearId,
          toBackendBalancePayload(balance),
          options
        );
      },

      upsertCashFlow(companyId, financialYearId, cashFlow, options = {}) {
        return api.upsertCashFlowStatement(
          companyId,
          financialYearId,
          toBackendCashFlowPayload(cashFlow),
          options
        );
      },

      /**
       * Saves all three statements sequentially so Cash Flow cross-statement checks
       * against Income Statement PBT and Balance Sheet Cash evaluate on the latest figures.
       */
      async upsertAllForYear(companyId, financialYearId, formState, options = {}) {
        const incomeDto = await this.upsertIncome(
          companyId,
          financialYearId,
          formState?.income || {},
          options
        );
        const balanceDto = await this.upsertBalance(
          companyId,
          financialYearId,
          formState?.balance || {},
          options
        );
        const cashFlowDto = await this.upsertCashFlow(
          companyId,
          financialYearId,
          formState?.cashFlow || {},
          options
        );
        return { incomeDto, balanceDto, cashFlowDto };
      },

      async deleteIncome(companyId, financialYearId, options = {}) {
        await api.deleteIncomeStatement(companyId, financialYearId, options);
        return true;
      },

      async deleteBalance(companyId, financialYearId, options = {}) {
        await api.deleteBalanceSheet(companyId, financialYearId, options);
        return true;
      },

      async deleteCashFlow(companyId, financialYearId, options = {}) {
        await api.deleteCashFlowStatement(companyId, financialYearId, options);
        return true;
      },
    };
  }

  // Offline / Demo mode — preserves existing Phase 3 localStorage behavior verbatim
  return {
    mode: 'demo',
    userId: null,

    async saveAllForYear(companyId, formState, originalYear = null) {
      const next = upsertThreeStatementRecord(loadCompanies(), companyId, formState, originalYear);
      saveCompanies(next);
      return next;
    },
  };
}
