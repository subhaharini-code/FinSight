// Financial Year Management API Service (Phase 8C.1 — mirrors Phase 8B.3 endpoints).
// Standalone module: NOT yet wired to replace localStorage repositories.

import { apiClient } from './apiClient.js';

export function createFinancialYearApi(client = apiClient) {
  const basePath = (companyId) => `/api/companies/${companyId}/financial-years`;

  return {
    createFinancialYear(companyId, payload, options) {
      return client.post(basePath(companyId), payload, options);
    },

    listFinancialYears(companyId, options) {
      return client.get(basePath(companyId), options);
    },

    getFinancialYear(companyId, financialYearId, options) {
      return client.get(`${basePath(companyId)}/${financialYearId}`, options);
    },

    updateFinancialYear(companyId, financialYearId, payload, options) {
      return client.put(`${basePath(companyId)}/${financialYearId}`, payload, options);
    },

    deleteFinancialYear(companyId, financialYearId, options) {
      return client.delete(`${basePath(companyId)}/${financialYearId}`, options);
    },
  };
}

export const financialYearApi = createFinancialYearApi();
