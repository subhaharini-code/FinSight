// Financial Year DTO <-> Frontend Model Mapper & Validators (Phase 8C.4)
// Matches backend `backend/app/schemas/financial_year.py` exactly.
// Never fabricates statement figures or sends ownership IDs.

const FY_RANGE_RE = /^(?:FY\s*)?(\d{4})\s*[-–—/]\s*(\d{2}|\d{4})$/i;
const FY_SINGLE_RE = /^(?:FY\s*)?(\d{4})$/i;
const CURRENCY_RE = /^[A-Z]{2,8}(?:_[A-Z]{1,6})?$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Normalizes fiscal year label identically to backend `normalize_fiscal_year`.
 * Returns canonical string (e.g. "FY 2025-26", "FY 2025") or throws Error.
 */
export function normalizeBackendFiscalYear(value) {
  const cleaned = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    throw new Error('Fiscal year is required (e.g., "FY 2025-26").');
  }

  const rangeMatch = FY_RANGE_RE.exec(cleaned);
  if (rangeMatch) {
    const startYear = Number(rangeMatch[1]);
    const endToken = rangeMatch[2];
    if (startYear < 1900 || startYear > 2100) {
      throw new Error('Fiscal year start must be between 1900 and 2100.');
    }
    const expectedEnd = startYear + 1;
    let endYear =
      endToken.length === 4 ? Number(endToken) : Math.floor(startYear / 100) * 100 + Number(endToken);
    if (endToken.length === 2 && endYear < startYear) {
      endYear += 100;
    }
    if (endYear !== expectedEnd) {
      throw new Error(
        `Fiscal year range must span two consecutive years (expected "${startYear}-${String(expectedEnd).slice(-2)}").`
      );
    }
    return `FY ${startYear}-${String(endYear).slice(-2)}`;
  }

  const singleMatch = FY_SINGLE_RE.exec(cleaned);
  if (singleMatch) {
    const year = Number(singleMatch[1]);
    if (year < 1900 || year > 2100) {
      throw new Error('Fiscal year must be between 1900 and 2100.');
    }
    return `FY ${year}`;
  }

  throw new Error('Invalid fiscal year format. Use e.g. "FY 2025-26", "FY 2025-2026", or "FY 2025".');
}

export function normalizeCurrencyCode(value) {
  const cleaned = String(value ?? '').trim().toUpperCase();
  if (!cleaned || !CURRENCY_RE.test(cleaned)) {
    throw new Error(
      'Invalid currency code. Use uppercase letters with optional unit suffix (e.g., "INR_CR", "INR", "USD", "USD_M").'
    );
  }
  return cleaned;
}

/**
 * Validates backend financial-year form values before hitting FastAPI.
 * Mirrors backend rules strictly without altering valid dates or labels.
 */
export function validateBackendFinancialYearForm(values = {}, existingYears = [], editingId = null) {
  const errors = {};
  let normalizedFy = null;

  try {
    normalizedFy = normalizeBackendFiscalYear(values.fiscalYear ?? values.fiscal_year ?? values.year);
  } catch (err) {
    errors.fiscalYear = err.message;
  }

  if (normalizedFy) {
    const dup = existingYears.some((fy) => {
      const sameId = editingId !== null && String(fy.id) === String(editingId);
      if (sameId) return false;
      try {
        return normalizeBackendFiscalYear(fy.fiscalYear || fy.year) === normalizedFy;
      } catch {
        return String(fy.fiscalYear || fy.year).trim().toLowerCase() === normalizedFy.toLowerCase();
      }
    });
    if (dup) {
      errors.fiscalYear = `Financial year "${normalizedFy}" already exists for this company.`;
    }
  }

  try {
    normalizeCurrencyCode(values.currency ?? 'INR_CR');
  } catch (err) {
    errors.currency = err.message;
  }

  const startRaw = values.startDate ?? values.start_date ?? '';
  const endRaw = values.endDate ?? values.end_date ?? '';
  const start = String(startRaw ?? '').trim();
  const end = String(endRaw ?? '').trim();

  if ((start && !end) || (!start && end)) {
    errors.startDate = 'Provide both start date and end date, or leave both blank.';
    errors.endDate = 'Provide both start date and end date, or leave both blank.';
  } else if (start && end) {
    if (!ISO_DATE_RE.test(start)) errors.startDate = 'Use YYYY-MM-DD date format.';
    if (!ISO_DATE_RE.test(end)) errors.endDate = 'Use YYYY-MM-DD date format.';
    if (!errors.startDate && !errors.endDate && start >= end) {
      errors.endDate = 'End date must be later than start date.';
    }
  }

  return errors;
}

/**
 * Converts a backend FinancialYearResponse DTO into frontend shape.
 * Preserves exact start_date, end_date, currency, and fiscal_year — NEVER fabricates statement rows.
 */
export function fromBackendFinancialYearDto(dto) {
  if (!dto || typeof dto !== 'object') return null;

  return {
    id: String(dto.id),
    backendId: dto.id,
    companyId: String(dto.company_id),
    backendCompanyId: dto.company_id,
    year: dto.fiscal_year,
    fiscalYear: dto.fiscal_year,
    startDate: dto.start_date ?? null,
    endDate: dto.end_date ?? null,
    currency: dto.currency || 'INR_CR',
    createdAt: dto.created_at || null,
    persistenceMode: 'backend',
  };
}

/**
 * Converts frontend form values into backend FinancialYearCreateRequest / UpdateRequest payload.
 * Preserves exact ISO dates (or null when omitted) and NEVER sends company_id / owner_user_id / statements.
 */
export function toBackendFinancialYearPayload(values = {}) {
  const fyInput = values.fiscalYear ?? values.fiscal_year ?? values.year;
  const startRaw = values.startDate ?? values.start_date ?? '';
  const endRaw = values.endDate ?? values.end_date ?? '';
  const currencyRaw = values.currency ?? 'INR_CR';

  const start = String(startRaw ?? '').trim();
  const end = String(endRaw ?? '').trim();

  return {
    fiscal_year: normalizeBackendFiscalYear(fyInput),
    start_date: start || null,
    end_date: end || null,
    currency: normalizeCurrencyCode(currencyRaw),
  };
}
