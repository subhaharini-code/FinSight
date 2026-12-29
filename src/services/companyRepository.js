// Modular Persistence Repository for FinSight Phase 2 (localStorage adapter)
// Designed so each method can be replaced 1:1 with async FastAPI + PostgreSQL API calls in Phase 3.

import { COMPANIES as SEED_COMPANIES } from '../data/mockData.js';
import { THREE_STATEMENT_SEEDS } from '../data/threeStatementSeeds.js';
import {
  buildThreeStatementModel,
  parseStrictNumber,
} from '../utils/threeStatements.js';
import {
  createSlugId,
  makeShortName,
  makeTicker,
  normalizeYearLabel,
  round,
  safeNum,
  sortFinancialYears,
} from '../utils/financialMetrics.js';

import { companyApi as defaultCompanyApi } from './companyApi.js';
import { fromBackendCompanyDto, toBackendCompanyPayload } from './companyMapper.js';

export const COMPANIES_STORAGE_KEY = 'finsight_phase2_companies_v1';
export const SELECTED_COMPANY_STORAGE_KEY = 'finsight_phase2_selected_company_v1';
export const AUTH_SELECTED_COMPANY_PREFIX = 'finsight_auth_selected_company_v1_';

const STORAGE_KEY = COMPANIES_STORAGE_KEY;
const SELECTED_KEY = SELECTED_COMPANY_STORAGE_KEY;

// Seed realistic incorporation years, descriptions, websites & full 14-field FY arrays
const SEED_PROFILES = {
  'aurum-precision': {
    incorporationYear: 1998,
    website: 'https://aurumprecision.demo',
    description:
      'Precision industrial tooling, CNC assemblies, and specialty alloy components serving Tier-1 automotive and aerospace OEMs across Western India.',
    financialYears: [
      {
        year: 'FY 2023–24',
        revenue: 198.4,
        cogs: 104.2,
        operatingExpenses: 56.4,
        ebitda: 37.8,
        depreciation: 7.4,
        interestExpense: 6.8,
        taxExpense: 6.0,
        netProfitOverride: 24.2,
        totalAssets: 178.0,
        totalLiabilities: 85.4,
        shareholdersEquity: 92.6,
        currentAssets: 69.5,
        currentLiabilities: 43.2,
        totalDebt: 72.1,
        cashAndEquivalents: 16.8,
      },
      {
        year: 'FY 2024–25',
        revenue: 221.2,
        cogs: 114.6,
        operatingExpenses: 61.7,
        ebitda: 44.9,
        depreciation: 7.9,
        interestExpense: 6.6,
        taxExpense: 7.8,
        netProfitOverride: 31.3,
        totalAssets: 197.4,
        totalLiabilities: 87.0,
        shareholdersEquity: 110.4,
        currentAssets: 79.2,
        currentLiabilities: 46.3,
        totalDebt: 78.4,
        cashAndEquivalents: 21.9,
      },
      {
        year: 'FY 2025–26',
        revenue: 248.6,
        cogs: 125.8,
        operatingExpenses: 69.6,
        ebitda: 53.2,
        depreciation: 8.3,
        interestExpense: 6.5,
        taxExpense: 9.0,
        netProfitOverride: 36.2,
        totalAssets: 217.8,
        totalLiabilities: 88.0,
        shareholdersEquity: 129.8,
        currentAssets: 90.0,
        currentLiabilities: 48.6,
        totalDebt: 80.5,
        cashAndEquivalents: 28.9,
      },
    ],
  },
  'veridian-logistics': {
    incorporationYear: 2012,
    website: 'https://veridianfreight.demo',
    description:
      'Tech-enabled intercity freight, EV urban mobility fleets, and cold-chain warehousing serving FMCG and e-commerce enterprises.',
    financialYears: [
      {
        year: 'FY 2023–24',
        revenue: 138.4,
        cogs: 72.1,
        operatingExpenses: 42.0,
        ebitda: 24.3,
        depreciation: 6.9,
        interestExpense: 4.1,
        taxExpense: 3.9,
        netProfitOverride: 11.3,
        totalAssets: 123.0,
        totalLiabilities: 64.6,
        shareholdersEquity: 58.4,
        currentAssets: 42.1,
        currentLiabilities: 29.8,
        totalDebt: 48.6,
        cashAndEquivalents: 11.9,
      },
      {
        year: 'FY 2024–25',
        revenue: 162.8,
        cogs: 83.9,
        operatingExpenses: 50.3,
        ebitda: 28.6,
        depreciation: 7.5,
        interestExpense: 4.8,
        taxExpense: 4.2,
        netProfitOverride: 19.9,
        totalAssets: 142.7,
        totalLiabilities: 73.8,
        shareholdersEquity: 68.9,
        currentAssets: 49.4,
        currentLiabilities: 33.4,
        totalDebt: 61.3,
        cashAndEquivalents: 13.5,
      },
      {
        year: 'FY 2025–26',
        revenue: 192.4,
        cogs: 96.5,
        operatingExpenses: 61.6,
        ebitda: 34.3,
        depreciation: 8.9,
        interestExpense: 5.5,
        taxExpense: 5.6,
        netProfitOverride: 21.8,
        totalAssets: 172.8,
        totalLiabilities: 93.2,
        shareholdersEquity: 79.6,
        currentAssets: 58.5,
        currentLiabilities: 38.0,
        totalDebt: 74.8,
        cashAndEquivalents: 16.4,
      },
    ],
  },
  'kaveri-medtech': {
    incorporationYear: 2006,
    website: 'https://kaverimedtech.demo',
    description:
      'Diagnostic imaging hardware, hospital telemetry platforms, and export-certified medical consumables distributed across 22 countries.',
    financialYears: [
      {
        year: 'FY 2023–24',
        revenue: 234.1,
        cogs: 101.8,
        operatingExpenses: 73.9,
        ebitda: 58.4,
        depreciation: 8.6,
        interestExpense: 3.6,
        taxExpense: 9.8,
        netProfitOverride: 40.1,
        totalAssets: 212.0,
        totalLiabilities: 63.8,
        shareholdersEquity: 148.2,
        currentAssets: 94.0,
        currentLiabilities: 46.5,
        totalDebt: 62.4,
        cashAndEquivalents: 38.2,
      },
      {
        year: 'FY 2024–25',
        revenue: 272.2,
        cogs: 115.6,
        operatingExpenses: 86.4,
        ebitda: 70.2,
        depreciation: 9.1,
        interestExpense: 3.9,
        taxExpense: 12.1,
        netProfitOverride: 48.5,
        totalAssets: 236.4,
        totalLiabilities: 64.4,
        shareholdersEquity: 172.0,
        currentAssets: 112.4,
        currentLiabilities: 53.0,
        totalDebt: 58.8,
        cashAndEquivalents: 46.4,
      },
      {
        year: 'FY 2025–26',
        revenue: 318.2,
        cogs: 132.4,
        operatingExpenses: 101.8,
        ebitda: 84.0,
        depreciation: 9.8,
        interestExpense: 4.1,
        taxExpense: 15.6,
        netProfitOverride: 58.9,
        totalAssets: 264.8,
        totalLiabilities: 66.2,
        shareholdersEquity: 198.6,
        currentAssets: 129.2,
        currentLiabilities: 55.2,
        totalDebt: 55.6,
        cashAndEquivalents: 50.8,
      },
    ],
  },
  'solis-renewables': {
    incorporationYear: 2015,
    website: 'https://solisgrid.demo',
    description:
      'Utility-scale solar generation parks, battery energy storage pilots, and long-term commercial PPA energy supply contracts.',
    financialYears: [
      {
        year: 'FY 2023–24',
        revenue: 128.4,
        cogs: 48.0,
        operatingExpenses: 44.2,
        ebitda: 36.2,
        depreciation: 12.0,
        interestExpense: 8.6,
        taxExpense: 3.4,
        netProfitOverride: 15.8,
        totalAssets: 231.4,
        totalLiabilities: 139.4,
        shareholdersEquity: 92.0,
        currentAssets: 48.8,
        currentLiabilities: 33.4,
        totalDebt: 112.2,
        cashAndEquivalents: 12.1,
      },
      {
        year: 'FY 2024–25',
        revenue: 142.5,
        cogs: 52.8,
        operatingExpenses: 48.9,
        ebitda: 40.8,
        depreciation: 13.4,
        interestExpense: 9.8,
        taxExpense: 3.2,
        netProfitOverride: 14.9,
        totalAssets: 254.0,
        totalLiabilities: 155.5,
        shareholdersEquity: 98.5,
        currentAssets: 52.2,
        currentLiabilities: 37.8,
        totalDebt: 128.4,
        cashAndEquivalents: 11.4,
      },
      {
        year: 'FY 2025–26',
        revenue: 154.8,
        cogs: 56.1,
        operatingExpenses: 55.2,
        ebitda: 43.5,
        depreciation: 14.8,
        interestExpense: 10.1,
        taxExpense: 4.3,
        netProfitOverride: 14.3,
        totalAssets: 268.2,
        totalLiabilities: 165.8,
        shareholdersEquity: 102.4,
        currentAssets: 51.2,
        currentLiabilities: 40.0,
        totalDebt: 145.4,
        cashAndEquivalents: 11.2,
      },
    ],
  },
};

function attachSeedThreeStatements(companyId, financialYears = []) {
  const companySeed = THREE_STATEMENT_SEEDS[companyId];
  if (!companySeed) return financialYears;
  return financialYears.map((fy) => {
    if (fy.threeStatements) return fy;
    const match = companySeed[fy.year];
    return match ? { ...fy, threeStatements: match } : fy;
  });
}

export function buildSeedCompanies() {
  return SEED_COMPANIES.map((c) => {
    const profile = SEED_PROFILES[c.id] || {};
    return {
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      ticker: c.ticker,
      industry: c.sector,
      description:
        profile.description ||
        `Illustrative corporate profile for ${c.name} in the ${c.sector} sector.`,
      location: c.headquarters,
      incorporationYear: profile.incorporationYear || 2010,
      website: profile.website || '',
      analyst: c.analyst,
      isIllustrative: true,
      useSeedSnapshot: true,
      financialYears: attachSeedThreeStatements(c.id, profile.financialYears || []),
      seedSnapshot: {
        creditRating: c.creditRating,
        outlook: c.outlook,
        healthScore: c.healthScore,
        riskTier: c.riskTier,
        pdEstimate: c.pdEstimate,
        altmanZ: c.altmanZ,
        fiscalYear: c.fiscalYear,
        kpis: c.kpis,
        chartSeries: c.chartSeries,
        healthBreakdown: c.healthBreakdown,
        ratios: c.ratios,
        riskFactors: c.riskFactors,
      },
      createdAt: '2026-03-01T10:00:00.000Z',
    };
  });
}

export function loadCompanies() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedCompanies();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = buildSeedCompanies();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    // Non-destructive Phase 3 enrichment: attach illustrative 3-statement seeds
    // ONLY to unmodified illustrative demo companies lacking threeStatements.
    // Existing user-created or user-modified records are NEVER overwritten.
    const enriched = parsed.map((c) => {
      if (c && c.isIllustrative && c.useSeedSnapshot) {
        return {
          ...c,
          financialYears: attachSeedThreeStatements(c.id, c.financialYears || []),
        };
      }
      return c;
    });
    return enriched;
  } catch {
    return buildSeedCompanies();
  }
}

export function saveCompanies(companies) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(companies));
  } catch {
    // Graceful no-op if storage quota is full or unavailable
  }
}

export function loadSelectedCompanyId(fallbackId) {
  try {
    return localStorage.getItem(SELECTED_KEY) || fallbackId || null;
  } catch {
    return fallbackId || null;
  }
}

export function saveSelectedCompanyId(id) {
  try {
    if (id) localStorage.setItem(SELECTED_KEY, id);
    else localStorage.removeItem(SELECTED_KEY);
  } catch {
    // no-op
  }
}

export function createCompanyRecord(payload) {
  const name = payload.name.trim();
  return {
    id: createSlugId(name),
    name,
    shortName: makeShortName(name),
    ticker: (payload.ticker || makeTicker(name)).trim().toUpperCase().slice(0, 6),
    industry: payload.industry.trim(),
    description: (payload.description || '').trim(),
    location: payload.location.trim(),
    incorporationYear: Number(payload.incorporationYear),
    website: (payload.website || '').trim(),
    analyst: (payload.analyst || 'Ananya Deshmukh').trim(),
    isIllustrative: false,
    useSeedSnapshot: false,
    financialYears: [],
    createdAt: new Date().toISOString(),
  };
}

export function applyCompanyUpdate(companies, id, updates) {
  return companies.map((c) => {
    if (c.id !== id) return c;
    const nextName = (updates.name ?? c.name).trim();
    return {
      ...c,
      name: nextName,
      shortName: updates.shortName || makeShortName(nextName),
      ticker: (updates.ticker ?? c.ticker ?? makeTicker(nextName)).trim().toUpperCase().slice(0, 6),
      industry: (updates.industry ?? c.industry).trim(),
      description: (updates.description ?? c.description ?? '').trim(),
      location: (updates.location ?? c.location).trim(),
      incorporationYear: Number(updates.incorporationYear ?? c.incorporationYear),
      website: (updates.website ?? c.website ?? '').trim(),
    };
  });
}

export function removeCompany(companies, id) {
  return companies.filter((c) => c.id !== id);
}

export function upsertFinancialYearRecord(companies, companyId, record, originalYear = null) {
  const normalizedYear = normalizeYearLabel(record.year);
  const cleanRecord = {
    year: normalizedYear,
    revenue: round(safeNum(record.revenue), 2),
    cogs: round(safeNum(record.cogs), 2),
    operatingExpenses: round(safeNum(record.operatingExpenses), 2),
    ebitda: round(safeNum(record.ebitda), 2),
    depreciation: round(safeNum(record.depreciation), 2),
    interestExpense: round(safeNum(record.interestExpense), 2),
    taxExpense: round(safeNum(record.taxExpense), 2),
    totalAssets: round(safeNum(record.totalAssets), 2),
    totalLiabilities: round(safeNum(record.totalLiabilities), 2),
    shareholdersEquity: round(safeNum(record.shareholdersEquity), 2),
    currentAssets: round(safeNum(record.currentAssets), 2),
    currentLiabilities: round(safeNum(record.currentLiabilities), 2),
    totalDebt: round(safeNum(record.totalDebt), 2),
    cashAndEquivalents: round(safeNum(record.cashAndEquivalents), 2),
  };

  return companies.map((c) => {
    if (c.id !== companyId) return c;
    const existing = c.financialYears || [];
    const targetNorm = originalYear
      ? normalizeYearLabel(originalYear).toLowerCase().replace(/[–—-]/g, '-')
      : null;

    let nextYears;
    if (targetNorm) {
      nextYears = existing.map((fy) => {
        const norm = normalizeYearLabel(fy.year).toLowerCase().replace(/[–—-]/g, '-');
        return norm === targetNorm ? cleanRecord : fy;
      });
    } else {
      nextYears = [...existing, cleanRecord];
    }

    return {
      ...c,
      useSeedSnapshot: false, // Switch to dynamic derived metrics once user modifies financials!
      financialYears: sortFinancialYears(nextYears),
    };
  });
}

export function deleteFinancialYearRecord(companies, companyId, yearLabel) {
  const targetNorm = normalizeYearLabel(yearLabel).toLowerCase().replace(/[–—-]/g, '-');
  return companies.map((c) => {
    if (c.id !== companyId) return c;
    const nextYears = (c.financialYears || []).filter((fy) => {
      const norm = normalizeYearLabel(fy.year).toLowerCase().replace(/[–—-]/g, '-');
      return norm !== targetNorm;
    });
    return {
      ...c,
      useSeedSnapshot: false,
      financialYears: sortFinancialYears(nextYears),
    };
  });
}

export function importValidCsvRows(companies, validRows) {
  let nextCompanies = [...companies];
  let importedCount = 0;
  let createdCompanies = 0;

  validRows.forEach((row) => {
    if (row.status !== 'valid') return;
    let target = nextCompanies.find(
      (c) => c.name.trim().toLowerCase() === row.companyName.trim().toLowerCase()
    );

    if (!target) {
      target = createCompanyRecord({
        name: row.companyName,
        industry: row.industry || 'Industrial Manufacturing',
        description: 'Imported via FinSight CSV Financial Data Importer.',
        location: 'India (Imported)',
        incorporationYear: new Date().getFullYear() - 5,
        website: '',
      });
      nextCompanies.push(target);
      createdCompanies += 1;
    }

    nextCompanies = upsertFinancialYearRecord(nextCompanies, target.id, row.record, null);
    importedCount += 1;
  });

  return { nextCompanies, importedCount, createdCompanies };
}

export function upsertThreeStatementRecord(companies, companyId, formState, originalYear = null) {
  const normalizedYear = normalizeYearLabel(formState.year);
  const parseGroup = (obj) =>
    Object.fromEntries(
      Object.entries(obj || {}).map(([k, v]) => [k, parseStrictNumber(v)])
    );

  const threeStatements = {
    source: 'three-statement',
    updatedAt: new Date().toISOString(),
    income: parseGroup(formState.income),
    balance: parseGroup(formState.balance),
    cashFlow: parseGroup(formState.cashFlow),
  };

  // Compute exact Phase 3 derived summary values to sync back into Phase 2 flat keys
  const model = buildThreeStatementModel({ year: normalizedYear, threeStatements });
  const inc = model.income.lines;
  const bal = model.balance.lines;

  const cleanRecord = {
    year: normalizedYear,
    revenue: inc.revenue ?? 0,
    cogs: inc.cogs ?? 0,
    operatingExpenses: inc.operatingExpenses ?? 0,
    ebitda: inc.ebitda ?? 0,
    depreciation: inc.depreciation ?? 0,
    interestExpense: inc.financeCosts ?? 0,
    taxExpense: inc.taxExpense ?? 0,
    totalAssets: bal.totalAssets ?? 0,
    totalLiabilities: bal.totalLiabilities ?? 0,
    shareholdersEquity: bal.totalEquity ?? 0,
    currentAssets: bal.totalCurrentAssets ?? 0,
    currentLiabilities: bal.totalCurrentLiabilities ?? 0,
    totalDebt: bal.totalDebt ?? 0,
    cashAndEquivalents: bal.cashAndEquivalents ?? 0,
    threeStatements,
  };

  return companies.map((c) => {
    if (c.id !== companyId) return c;
    const existing = c.financialYears || [];
    const targetNorm = originalYear
      ? normalizeYearLabel(originalYear).toLowerCase().replace(/[–—-]/g, '-')
      : null;

    let nextYears;
    if (targetNorm) {
      nextYears = existing.map((fy) => {
        const norm = normalizeYearLabel(fy.year).toLowerCase().replace(/[–—-]/g, '-');
        return norm === targetNorm ? cleanRecord : fy;
      });
    } else {
      nextYears = [...existing, cleanRecord];
    }

    return {
      ...c,
      useSeedSnapshot: false,
      financialYears: sortFinancialYears(nextYears),
    };
  });
}

export function resetToDemoSeed() {
  const seeded = buildSeedCompanies();
  saveCompanies(seeded);
  saveSelectedCompanyId(seeded[0]?.id || null);
  return seeded;
}

/**
 * Strictly READ-ONLY snapshot of any companies already saved in Phase 1-7 localStorage.
 * Returns [] if none exist; NEVER creates, modifies, or deletes localStorage entries.
 */
export function readLegacyLocalCompanies(storage = null) {
  try {
    const store = storage || (typeof globalThis !== 'undefined' ? globalThis.localStorage : null);
    if (!store) return [];
    const raw = store.getItem(COMPANIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Dual-mode Company Repository Factory (Phase 8C.2):
 *  - mode: 'demo'          -> localStorage persistence (offline Phase 1-7 behavior)
 *  - mode: 'authenticated' -> FastAPI + PostgreSQL via companyApi (per-user isolated)
 */
export function createCompanyRepository({
  mode = 'demo',
  api = defaultCompanyApi,
  storage = null,
  userId = null,
} = {}) {
  const resolveStorage = () =>
    storage || (typeof globalThis !== 'undefined' ? globalThis.localStorage : null);

  if (mode === 'authenticated') {
    if (userId === null || userId === undefined) {
      throw new Error('userId is required for authenticated company repository mode.');
    }
    const selectedKey = `${AUTH_SELECTED_COMPANY_PREFIX}${String(userId)}`;

    return {
      mode: 'authenticated',
      userId,

      async loadAll(options = {}) {
        const list = await api.listCompanies(options);
        if (!Array.isArray(list)) return [];
        return list.map(fromBackendCompanyDto).filter(Boolean);
      },

      async getById(companyId, options = {}) {
        const dto = await api.getCompany(companyId, options);
        return fromBackendCompanyDto(dto);
      },

      async create(formValues, options = {}) {
        const payload = toBackendCompanyPayload(formValues);
        const dto = await api.createCompany(payload, options);
        return fromBackendCompanyDto(dto);
      },

      async update(companyId, formValues, options = {}) {
        const payload = toBackendCompanyPayload(formValues);
        const dto = await api.updateCompany(companyId, payload, options);
        return fromBackendCompanyDto(dto);
      },

      async remove(companyId, options = {}) {
        await api.deleteCompany(companyId, options);
        return true;
      },

      loadSelectedId() {
        try {
          const store = resolveStorage();
          return store ? store.getItem(selectedKey) || null : null;
        } catch {
          return null;
        }
      },

      saveSelectedId(companyId) {
        try {
          const store = resolveStorage();
          if (!store) return;
          if (companyId !== null && companyId !== undefined && String(companyId).trim() !== '') {
            store.setItem(selectedKey, String(companyId));
          } else {
            store.removeItem(selectedKey);
          }
        } catch {
          // Graceful no-op
        }
      },
    };
  }

  // Offline / Demo mode — preserves existing Phase 1-7 localStorage behavior verbatim
  return {
    mode: 'demo',
    userId: null,

    async loadAll() {
      return loadCompanies();
    },

    async getById(companyId) {
      const list = loadCompanies();
      return list.find((c) => String(c.id) === String(companyId)) || null;
    },

    async create(formValues) {
      const created = createCompanyRecord(formValues);
      const next = [...loadCompanies(), created];
      saveCompanies(next);
      return created;
    },

    async update(companyId, formValues) {
      const next = applyCompanyUpdate(loadCompanies(), companyId, formValues);
      saveCompanies(next);
      return next.find((c) => String(c.id) === String(companyId)) || null;
    },

    async remove(companyId) {
      const next = removeCompany(loadCompanies(), companyId);
      saveCompanies(next);
      return true;
    },

    loadSelectedId(fallbackId = null) {
      return loadSelectedCompanyId(fallbackId);
    },

    saveSelectedId(companyId) {
      saveSelectedCompanyId(companyId);
    },
  };
}

