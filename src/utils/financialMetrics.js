// Validation, formatting, and field definitions for Phase 2 Financial Data Entry
// All monetary values are standardized in ₹ Crores (Cr).

export const INDUSTRY_OPTIONS = [
  'Industrial Manufacturing',
  'Supply Chain & Logistics',
  'Healthcare Devices',
  'Clean Energy & Utilities',
  'Financial Services',
  'Information Technology',
  'Consumer Goods (FMCG)',
  'Pharmaceuticals',
  'Infrastructure & EPC',
  'Automotive & EV',
  'Telecom & Digital',
  'Chemicals & Materials',
];

export const FINANCIAL_FIELDS = [
  // Income Statement
  {
    key: 'revenue',
    label: 'Revenue',
    group: 'Income Statement',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 248.6',
    help: 'Total operating revenue (₹ Cr)',
  },
  {
    key: 'cogs',
    label: 'Cost of Goods Sold',
    group: 'Income Statement',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 125.8',
    help: 'Direct material & production costs (₹ Cr)',
  },
  {
    key: 'operatingExpenses',
    label: 'Operating Expenses',
    group: 'Income Statement',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 69.6',
    help: 'Employee, SG&A & other OpEx (₹ Cr)',
  },
  {
    key: 'ebitda',
    label: 'EBITDA',
    group: 'Income Statement',
    required: true,
    allowNegative: true,
    placeholder: 'e.g., 53.2',
    help: 'Operating profit before D&A (₹ Cr)',
  },
  {
    key: 'depreciation',
    label: 'Depreciation',
    group: 'Income Statement',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 8.3',
    help: 'Depreciation & amortisation (₹ Cr)',
  },
  {
    key: 'interestExpense',
    label: 'Interest Expense',
    group: 'Income Statement',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 6.5',
    help: 'Total finance charges (₹ Cr)',
  },
  {
    key: 'taxExpense',
    label: 'Tax Expense',
    group: 'Income Statement',
    required: true,
    allowNegative: true,
    placeholder: 'e.g., 9.0',
    help: 'Income tax provision (₹ Cr)',
  },
  // Balance Sheet
  {
    key: 'totalAssets',
    label: 'Total Assets',
    group: 'Balance Sheet',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 217.8',
    help: 'Current + non-current assets (₹ Cr)',
  },
  {
    key: 'totalLiabilities',
    label: 'Total Liabilities',
    group: 'Balance Sheet',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 88.0',
    help: 'Total obligations & borrowings (₹ Cr)',
  },
  {
    key: 'shareholdersEquity',
    label: "Shareholders' Equity",
    group: 'Balance Sheet',
    required: true,
    allowNegative: true,
    placeholder: 'e.g., 129.8',
    help: 'Total net worth / book equity (₹ Cr)',
  },
  // Liquidity & Debt
  {
    key: 'currentAssets',
    label: 'Current Assets',
    group: 'Liquidity & Debt',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 90.0',
    help: 'Assets realizable within 12 months (₹ Cr)',
  },
  {
    key: 'currentLiabilities',
    label: 'Current Liabilities',
    group: 'Liquidity & Debt',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 48.6',
    help: 'Obligations due within 12 months (₹ Cr)',
  },
  {
    key: 'totalDebt',
    label: 'Total Debt',
    group: 'Liquidity & Debt',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 80.5',
    help: 'Short-term + long-term borrowings (₹ Cr)',
  },
  {
    key: 'cashAndEquivalents',
    label: 'Cash and Cash Equivalents',
    group: 'Liquidity & Debt',
    required: true,
    allowNegative: false,
    placeholder: 'e.g., 28.9',
    help: 'Unrestricted cash & liquid treasury (₹ Cr)',
  },
];

export const EMPTY_FINANCIAL_VALUES = FINANCIAL_FIELDS.reduce((acc, field) => {
  acc[field.key] = '';
  return acc;
}, {});

export function normalizeYearLabel(input) {
  return String(input || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function sortFinancialYears(years = []) {
  const extractStartYear = (label) => {
    const match = String(label || '').match(/(\d{4})/);
    if (match) return parseInt(match[1], 10);
    const shortMatch = String(label || '').match(/(\d{2})/);
    if (shortMatch) return 2000 + parseInt(shortMatch[1], 10);
    return 0;
  };
  return [...years].sort((a, b) => extractStartYear(a.year) - extractStartYear(b.year));
}

export function safeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function round(val, decimals = 2) {
  const factor = Math.pow(10, decimals);
  return Math.round((Number(val) || 0) * factor) / factor;
}

export function validateCompanyForm(values) {
  const errors = {};
  const name = (values.name || '').trim();
  const industry = (values.industry || '').trim();
  const location = (values.location || '').trim();
  const yearRaw = String(values.incorporationYear ?? '').trim();
  const website = (values.website || '').trim();

  if (!name) {
    errors.name = 'Company name is required.';
  } else if (name.length < 2) {
    errors.name = 'Enter at least 2 characters.';
  }

  if (!industry) {
    errors.industry = 'Please select or specify an industry.';
  }

  if (!location) {
    errors.location = 'Headquarters location is required.';
  }

  if (yearRaw !== '') {
    const yr = Number(yearRaw);
    const maxYear = new Date().getFullYear();
    if (!Number.isInteger(yr) || yr < 1800 || yr > maxYear) {
      errors.incorporationYear = `Enter a valid year between 1800 and ${maxYear}.`;
    }
  } else {
    errors.incorporationYear = 'Incorporation year is required.';
  }

  if (website) {
    const normalized = website.startsWith('http://') || website.startsWith('https://')
      ? website
      : `https://${website}`;
    try {
      const parsed = new URL(normalized);
      if (!parsed.hostname.includes('.')) {
        errors.website = 'Enter a valid website domain (e.g., example.com).';
      }
    } catch {
      errors.website = 'Enter a valid URL (e.g., https://company.com).';
    }
  }

  return errors;
}

export function validateFinancialYearForm(values, existingYears = [], originalYear = null) {
  const errors = {};
  const yearLabel = normalizeYearLabel(values.year);

  if (!yearLabel) {
    errors.year = 'Financial year label is required (e.g., FY 2025–26).';
  } else {
    const normalizedTarget = yearLabel.toLowerCase().replace(/[–—-]/g, '-');
    const normalizedOriginal = originalYear
      ? normalizeYearLabel(originalYear).toLowerCase().replace(/[–—-]/g, '-')
      : null;

    const duplicate = existingYears.some((item) => {
      const existingNorm = normalizeYearLabel(item.year).toLowerCase().replace(/[–—-]/g, '-');
      return existingNorm === normalizedTarget && existingNorm !== normalizedOriginal;
    });

    if (duplicate) {
      errors.year = `Financial year "${yearLabel}" already exists for this company.`;
    }
  }

  FINANCIAL_FIELDS.forEach((field) => {
    const raw = values[field.key];
    if (raw === '' || raw === null || raw === undefined) {
      errors[field.key] = `${field.label} is required.`;
      return;
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      errors[field.key] = `${field.label} must be a valid number.`;
      return;
    }
    if (!field.allowNegative && num < 0) {
      errors[field.key] = `${field.label} cannot be negative.`;
    }
  });

  if (!errors.currentLiabilities && Number(values.currentLiabilities) === 0) {
    errors.currentLiabilities = 'Current Liabilities must be greater than 0 to compute ratios.';
  }

  return errors;
}

export function computeNetProfitFromRecord(rec) {
  if (rec && Number.isFinite(Number(rec.netProfitOverride))) {
    return Number(rec.netProfitOverride);
  }
  const ebitda = safeNum(rec?.ebitda);
  const depreciation = safeNum(rec?.depreciation);
  const interest = safeNum(rec?.interestExpense);
  const tax = safeNum(rec?.taxExpense);
  return round(ebitda - depreciation - interest - tax, 1);
}

export function formatWebsiteHref(website) {
  if (!website) return '';
  const trimmed = String(website).trim();
  if (!trimmed) return '';
  // Reject explicit non-HTTP(S) schemes such as javascript:, data:, vbscript:, file:
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function makeShortName(name = '') {
  const cleaned = String(name)
    .replace(/\b(Limited|Ltd\.?|Pvt\.?|Private|Corp\.?|Corporation|Inc\.?|LLC|Industries|Systems|Company|Co\.?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const words = (cleaned || name.trim()).split(' ');
  return words.slice(0, 2).join(' ') || name.trim();
}

export function makeTicker(name = '') {
  const words = String(name)
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'CORP';
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return words
    .map((w) => w[0])
    .join('')
    .slice(0, 5)
    .toUpperCase();
}

export function createSlugId(name) {
  const base = String(name || 'company')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || 'company'}-${rand}`;
}

