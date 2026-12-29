// Dual-Mode Financial Year Repository (Phase 8C.4)
//  - mode: 'authenticated' -> FastAPI + PostgreSQL via financialYearApi (JWT enforced by apiClient)
//  - mode: 'demo'          -> Existing Phase 2 localStorage functions (zero backend calls)
//
// Never trusts frontend ownership IDs and never creates default financial statements.

import { financialYearApi as defaultFinancialYearApi } from './financialYearApi.js';
import {
  fromBackendFinancialYearDto,
  toBackendFinancialYearPayload,
} from './financialYearMapper.js';
import {
  deleteFinancialYearRecord,
  loadCompanies,
  saveCompanies,
  upsertFinancialYearRecord,
} from './companyRepository.js';

export function createFinancialYearRepository({
  mode = 'demo',
  api = defaultFinancialYearApi,
  userId = null,
} = {}) {
  if (mode === 'authenticated') {
    if (userId === null || userId === undefined) {
      throw new Error('userId is required for authenticated financial year repository mode.');
    }

    return {
      mode: 'authenticated',
      userId,

      async listByCompany(companyId, options = {}) {
        const rows = await api.listFinancialYears(companyId, options);
        if (!Array.isArray(rows)) return [];
        return rows.map(fromBackendFinancialYearDto).filter(Boolean);
      },

      async getById(companyId, financialYearId, options = {}) {
        const dto = await api.getFinancialYear(companyId, financialYearId, options);
        return fromBackendFinancialYearDto(dto);
      },

      async create(companyId, values, options = {}) {
        const payload = toBackendFinancialYearPayload(values);
        const dto = await api.createFinancialYear(companyId, payload, options);
        return fromBackendFinancialYearDto(dto);
      },

      async update(companyId, financialYearId, values, options = {}) {
        const payload = toBackendFinancialYearPayload(values);
        const dto = await api.updateFinancialYear(companyId, financialYearId, payload, options);
        return fromBackendFinancialYearDto(dto);
      },

      async remove(companyId, financialYearId, options = {}) {
        await api.deleteFinancialYear(companyId, financialYearId, options);
        return true;
      },
    };
  }

  // Offline / Demo mode — preserves existing Phase 2 localStorage behavior verbatim
  return {
    mode: 'demo',
    userId: null,

    async listByCompany(companyId) {
      const companies = loadCompanies();
      const target = companies.find((c) => String(c.id) === String(companyId));
      return target ? [...(target.financialYears || [])] : [];
    },

    async create(companyId, record) {
      const next = upsertFinancialYearRecord(loadCompanies(), companyId, record, null);
      saveCompanies(next);
      const target = next.find((c) => String(c.id) === String(companyId));
      return target ? [...(target.financialYears || [])] : [];
    },

    async update(companyId, originalYear, record) {
      const next = upsertFinancialYearRecord(loadCompanies(), companyId, record, originalYear);
      saveCompanies(next);
      const target = next.find((c) => String(c.id) === String(companyId));
      return target ? [...(target.financialYears || [])] : [];
    },

    async remove(companyId, yearLabel) {
      const next = deleteFinancialYearRecord(loadCompanies(), companyId, yearLabel);
      saveCompanies(next);
      const target = next.find((c) => String(c.id) === String(companyId));
      return target ? [...(target.financialYears || [])] : [];
    },
  };
}
