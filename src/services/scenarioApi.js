// Saved Scenarios API Service (Phase 8C.1 — mirrors Phase 8B.5 endpoints).
// Standalone module: NOT yet wired to replace localStorage scenarioRepository.js.

import { apiClient } from './apiClient.js';

export function createScenarioApi(client = apiClient) {
  const basePath = (companyId) => `/api/companies/${companyId}/scenarios`;

  return {
    createScenario(companyId, payload, options) {
      return client.post(basePath(companyId), payload, options);
    },

    listScenarios(companyId, { baseFiscalYear, limit, offset, ...options } = {}) {
      return client.get(basePath(companyId), {
        ...options,
        query: {
          base_fiscal_year: baseFiscalYear,
          limit,
          offset,
        },
      });
    },

    getScenario(companyId, scenarioId, options) {
      return client.get(`${basePath(companyId)}/${scenarioId}`, options);
    },

    updateScenario(companyId, scenarioId, payload, options) {
      return client.put(`${basePath(companyId)}/${scenarioId}`, payload, options);
    },

    deleteScenario(companyId, scenarioId, options) {
      return client.delete(`${basePath(companyId)}/${scenarioId}`, options);
    },
  };
}

export const scenarioApi = createScenarioApi();
