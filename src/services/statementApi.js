// Three Financial Statements API Service (Phase 8C.1 — mirrors Phase 8B.4 endpoints).
//
// DECIMAL PRECISION GUARANTEE:
// Backend Numeric(18, 4) values arrive as exact JSON strings (e.g. "248.6000").
// This service preserves every monetary field verbatim (never calling parseFloat/Number),
// keeping API mapping strictly separate from calculation engines.

import { apiClient } from './apiClient.js';
import { toDecimalStringOrNull } from './decimalUtils.js';

function normalizeStatementPayload(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const normalized = {};
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined) return;
    normalized[key] = value === null ? null : toDecimalStringOrNull(value) ?? value;
  });
  return normalized;
}

export function createStatementApi(client = apiClient) {
  const basePath = (companyId, financialYearId) =>
    `/api/companies/${companyId}/financial-years/${financialYearId}`;

  return {
    // Income Statement
    upsertIncomeStatement(companyId, financialYearId, payload, options) {
      return client.put(
        `${basePath(companyId, financialYearId)}/income-statement`,
        normalizeStatementPayload(payload),
        options
      );
    },
    getIncomeStatement(companyId, financialYearId, options) {
      return client.get(`${basePath(companyId, financialYearId)}/income-statement`, options);
    },
    deleteIncomeStatement(companyId, financialYearId, options) {
      return client.delete(`${basePath(companyId, financialYearId)}/income-statement`, options);
    },

    // Balance Sheet
    upsertBalanceSheet(companyId, financialYearId, payload, options) {
      return client.put(
        `${basePath(companyId, financialYearId)}/balance-sheet`,
        normalizeStatementPayload(payload),
        options
      );
    },
    getBalanceSheet(companyId, financialYearId, options) {
      return client.get(`${basePath(companyId, financialYearId)}/balance-sheet`, options);
    },
    deleteBalanceSheet(companyId, financialYearId, options) {
      return client.delete(`${basePath(companyId, financialYearId)}/balance-sheet`, options);
    },

    // Cash Flow Statement (Indirect Method)
    upsertCashFlowStatement(companyId, financialYearId, payload, options) {
      return client.put(
        `${basePath(companyId, financialYearId)}/cash-flow-statement`,
        normalizeStatementPayload(payload),
        options
      );
    },
    getCashFlowStatement(companyId, financialYearId, options) {
      return client.get(`${basePath(companyId, financialYearId)}/cash-flow-statement`, options);
    },
    deleteCashFlowStatement(companyId, financialYearId, options) {
      return client.delete(`${basePath(companyId, financialYearId)}/cash-flow-statement`, options);
    },
  };
}

export const statementApi = createStatementApi();
