// Company DTO <-> Frontend Model Mapper (Phase 8C.2)
// Matches backend `backend/app/schemas/company.py` exactly.
// Never sends ownership fields (owner_user_id / id) to the backend.

import { makeShortName, makeTicker } from '../utils/financialMetrics.js';

/**
 * Converts a backend CompanyResponse DTO into the frontend company record shape.
 * Uses stringified `id` for safe UI/select comparisons while retaining numeric `backendId`.
 */
export function fromBackendCompanyDto(dto) {
  if (!dto || typeof dto !== 'object') return null;

  const name = String(dto.name || '').trim();
  const industry = String(dto.industry || '').trim();
  const rawTicker = typeof dto.ticker === 'string' && dto.ticker.trim()
    ? dto.ticker.trim().toUpperCase()
    : makeTicker(name);

  return {
    id: String(dto.id),
    backendId: dto.id,
    ownerUserId: dto.owner_user_id ?? null,
    name,
    shortName: makeShortName(name),
    ticker: rawTicker,
    industry,
    sector: industry,
    description: dto.description ?? '',
    location: dto.location ?? '',
    headquarters: dto.location ?? '',
    incorporationYear: dto.incorporation_year ?? null,
    website: dto.website ?? '',
    analyst: 'Authenticated Workspace',
    isIllustrative: false,
    useSeedSnapshot: false,
    persistenceMode: 'backend',
    financialYears: [],
    createdAt: dto.created_at || null,
    updatedAt: dto.updated_at || null,
  };
}

/**
 * Converts frontend CompanyFormModal values (or legacy local company record)
 * into a clean backend CompanyCreateRequest / CompanyUpdateRequest payload.
 * Omits owner_user_id / id so FastAPI extra="forbid" validation passes cleanly.
 */
export function toBackendCompanyPayload(values) {
  const name = String(values?.name || '').trim();
  const industry = String(values?.industry || values?.sector || '').trim();
  const description = String(values?.description || '').trim();
  const location = String(values?.location || values?.headquarters || '').trim();
  const website = String(values?.website || '').trim();
  const ticker = String(values?.ticker || '').trim().toUpperCase();

  let incorporationYear = null;
  if (
    values?.incorporationYear !== undefined &&
    values?.incorporationYear !== null &&
    String(values.incorporationYear).trim() !== ''
  ) {
    const parsed = Number(values.incorporationYear);
    if (Number.isInteger(parsed)) {
      incorporationYear = parsed;
    }
  }

  return {
    name,
    industry,
    description: description || null,
    location: location || null,
    incorporation_year: incorporationYear,
    website: website || null,
    ticker: ticker || null,
  };
}
