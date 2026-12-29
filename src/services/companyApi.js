// Company Management API Service (Phase 8C.1 — mirrors Phase 8B.2 endpoints).
// Standalone module: NOT yet wired to replace localStorage companyRepository.js.

import { apiClient } from './apiClient.js';

export function createCompanyApi(client = apiClient) {
  return {
    createCompany(payload, options) {
      return client.post('/api/companies', payload, options);
    },

    listCompanies({ industry, search, ...options } = {}) {
      return client.get('/api/companies', {
        ...options,
        query: { industry, search },
      });
    },

    getCompany(companyId, options) {
      return client.get(`/api/companies/${companyId}`, options);
    },

    updateCompany(companyId, payload, options) {
      return client.put(`/api/companies/${companyId}`, payload, options);
    },

    deleteCompany(companyId, options) {
      return client.delete(`/api/companies/${companyId}`, options);
    },
  };
}

export const companyApi = createCompanyApi();
