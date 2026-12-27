// Zero-dependency CSV parser, validator, and sample template builder for Phase 2 CSV Import.
import {
  FINANCIAL_FIELDS,
  normalizeYearLabel,
  round,
} from './financialMetrics.js';

const HEADER_ALIASES = {
  companyName: ['company name', 'company', 'entity', 'name', 'companyname'],
  industry: ['industry', 'sector'],
  year: ['financial year', 'year', 'fy', 'fiscal year', 'period', 'financialyear'],
  revenue: ['revenue', 'total revenue', 'sales', 'turnover'],
  cogs: ['cost of goods sold', 'cogs', 'cost of materials', 'direct costs'],
  operatingExpenses: ['operating expenses', 'opex', 'operating expense', 'operatingexpenses'],
  ebitda: ['ebitda'],
  depreciation: ['depreciation', 'd&a', 'depreciation and amortisation', 'amortization'],
  interestExpense: ['interest expense', 'interest', 'finance costs', 'interestexpense'],
  taxExpense: ['tax expense', 'tax', 'taxes', 'taxexpense'],
  totalAssets: ['total assets', 'assets', 'totalassets'],
  totalLiabilities: ['total liabilities', 'liabilities', 'totalliabilities'],
  shareholdersEquity: ["shareholders' equity", 'shareholders equity', 'equity', 'net worth', 'shareholdersequity'],
  currentAssets: ['current assets', 'currentassets'],
  currentLiabilities: ['current liabilities', 'currentliabilities'],
  totalDebt: ['total debt', 'debt', 'borrowings', 'totaldebt'],
  cashAndEquivalents: ['cash and cash equivalents', 'cash', 'cash equivalents', 'cashandequivalents'],
};

function normalizeHeader(h) {
  return String(h || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function mapHeaderKey(rawHeader) {
  const norm = normalizeHeader(rawHeader);
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    if (aliases.includes(norm)) return key;
  }
  return null;
}

// RFC-4180 aware CSV line parser handling quoted commas and escaped quotes
function parseCsvLines(csvText) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((val) => String(val).trim() !== ''));
}

export function parseAndValidateFinancialCsv(csvText, existingCompanies = []) {
  const rawRows = parseCsvLines(String(csvText || ''));

  if (rawRows.length < 2) {
    return {
      fatalError:
        'CSV file must include a header row and at least one data row.',
      rows: [],
      summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
    };
  }

  const headerRow = rawRows[0];
  const columnMap = {};
  headerRow.forEach((h, idx) => {
    const mapped = mapHeaderKey(h);
    if (mapped) columnMap[idx] = mapped;
  });

  const mappedKeys = new Set(Object.values(columnMap));
  const requiredHeaders = ['companyName', 'year', ...FINANCIAL_FIELDS.map((f) => f.key)];
  const missingHeaders = requiredHeaders.filter((key) => !mappedKeys.has(key));

  if (missingHeaders.length > 0) {
    const friendly = missingHeaders.map((key) => {
      if (key === 'companyName') return 'Company Name';
      if (key === 'year') return 'Financial Year';
      return FINANCIAL_FIELDS.find((f) => f.key === key)?.label || key;
    });
    return {
      fatalError: `Missing required CSV column(s): ${friendly.join(', ')}. Download the sample template for the exact format.`,
      rows: [],
      summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
    };
  }

  // Track existing company-FY pairs for duplicate detection
  const existingKeys = new Set();
  existingCompanies.forEach((company) => {
    const cKey = company.name.trim().toLowerCase();
    (company.financialYears || []).forEach((fy) => {
      const yKey = normalizeYearLabel(fy.year).toLowerCase().replace(/[–—-]/g, '-');
      existingKeys.add(`${cKey}::${yKey}`);
    });
  });

  const seenInCsv = new Set();
  const parsedRows = [];

  for (let rIdx = 1; rIdx < rawRows.length; rIdx += 1) {
    const cells = rawRows[rIdx];
    const obj = {};
    Object.entries(columnMap).forEach(([colIdx, fieldKey]) => {
      obj[fieldKey] = String(cells[colIdx] ?? '').trim();
    });

    const errors = [];
    const warnings = [];
    const companyName = obj.companyName || '';
    const year = normalizeYearLabel(obj.year || '');
    const industry = obj.industry || 'Industrial Manufacturing';

    if (!companyName) errors.push('Missing company name.');
    if (!year) errors.push('Missing financial year.');

    const record = { year };

    FINANCIAL_FIELDS.forEach((field) => {
      const rawVal = obj[field.key];
      if (rawVal === '' || rawVal === undefined) {
        errors.push(`Missing ${field.label}.`);
        return;
      }
      const cleanedVal = rawVal.replace(/[₹$,\s]/g, '');
      const num = Number(cleanedVal);
      if (!Number.isFinite(num)) {
        errors.push(`${field.label} ("${rawVal}") is not a valid number.`);
        return;
      }
      if (!field.allowNegative && num < 0) {
        errors.push(`${field.label} cannot be negative.`);
        return;
      }
      if (field.key === 'currentLiabilities' && num === 0) {
        errors.push('Current Liabilities cannot be 0.');
        return;
      }
      record[field.key] = round(num, 2);
    });

    const pairKey = `${companyName.toLowerCase()}::${year.toLowerCase().replace(/[–—-]/g, '-')}`;
    let isDuplicate = false;

    if (companyName && year) {
      if (seenInCsv.has(pairKey)) {
        isDuplicate = true;
        errors.push(`Duplicate row for ${companyName} (${year}) inside this CSV.`);
      } else if (existingKeys.has(pairKey)) {
        isDuplicate = true;
        warnings.push(`${companyName} (${year}) already exists — row will be skipped.`);
      }
      seenInCsv.add(pairKey);
    }

    const matchedCompany = existingCompanies.find(
      (c) => c.name.trim().toLowerCase() === companyName.toLowerCase()
    );

    const status = errors.length > 0 ? 'invalid' : isDuplicate ? 'duplicate' : 'valid';

    parsedRows.push({
      rowNumber: rIdx + 1,
      companyName,
      industry,
      year,
      matchedCompanyId: matchedCompany?.id || null,
      matchedExisting: Boolean(matchedCompany),
      record,
      status,
      errors,
      warnings,
    });
  }

  return {
    fatalError: null,
    rows: parsedRows,
    summary: {
      total: parsedRows.length,
      valid: parsedRows.filter((r) => r.status === 'valid').length,
      invalid: parsedRows.filter((r) => r.status === 'invalid').length,
      duplicates: parsedRows.filter((r) => r.status === 'duplicate').length,
    },
  };
}

export function buildSampleCsvTemplate() {
  const headers = [
    'Company Name',
    'Industry',
    'Financial Year',
    'Revenue',
    'Cost of Goods Sold',
    'Operating Expenses',
    'EBITDA',
    'Depreciation',
    'Interest Expense',
    'Tax Expense',
    'Total Assets',
    'Total Liabilities',
    "Shareholders' Equity",
    'Current Assets',
    'Current Liabilities',
    'Total Debt',
    'Cash and Cash Equivalents',
  ];

  const rows = [
    [
      'Meridian Precision Corp.',
      'Industrial Manufacturing',
      'FY 2024–25',
      '182.4',
      '96.2',
      '48.5',
      '37.7',
      '6.4',
      '5.1',
      '6.5',
      '164.0',
      '71.2',
      '92.8',
      '68.4',
      '38.0',
      '52.4',
      '21.6',
    ],
    [
      'Meridian Precision Corp.',
      'Industrial Manufacturing',
      'FY 2025–26',
      '214.8',
      '110.5',
      '54.8',
      '49.5',
      '7.1',
      '4.9',
      '9.3',
      '186.5',
      '74.8',
      '111.7',
      '82.0',
      '41.2',
      '49.0',
      '29.4',
    ],
    [
      'Helios BioLabs Ltd.',
      'Pharmaceuticals',
      'FY 2025–26',
      '146.2',
      '61.4',
      '46.0',
      '38.8',
      '5.2',
      '2.4',
      '7.8',
      '158.0',
      '44.5',
      '113.5',
      '74.2',
      '30.1',
      '24.0',
      '31.8',
    ],
  ];

  return [headers.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
}

