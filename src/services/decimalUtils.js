// Decimal String Precision Helpers for Financial API Integration (Phase 8C.1)
//
// Backend SQLAlchemy Numeric(18, 4) columns serialize as exact JSON strings (e.g. "248.6000")
// to prevent IEEE-754 floating-point rounding drift over the wire. Keep financial values as
// strings inside API layers and format/convert only explicitly at presentation or calculation boundaries.

const DECIMAL_RE = /^-?\d+(?:\.\d+)?$/;

/**
 * Returns true if value is a valid exact decimal string (e.g. "248.6000", "-12.5").
 */
export function isDecimalString(value) {
  return typeof value === 'string' && DECIMAL_RE.test(value.trim());
}

/**
 * Preserves an exact decimal string or converts a finite number to a fixed-precision string.
 * Returns null for null, undefined, empty string, NaN, or Infinity.
 * Never silently coerces missing values to "0".
 */
export function toDecimalStringOrNull(value, maxScale = 4) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!DECIMAL_RE.test(trimmed)) return null;
    return trimmed;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return value.toFixed(maxScale);
  }

  return null;
}

/**
 * Formats an exact decimal string with locale separators without routing through parseFloat.
 * Preserves precision for arbitrarily large integers up to Numeric(18, 4).
 */
export function formatDecimalString(value, fractionDigits = 2) {
  const clean = toDecimalStringOrNull(value);
  if (clean === null) return null;

  const negative = clean.startsWith('-');
  const unsigned = negative ? clean.slice(1) : clean;
  const [intPartRaw, fracPartRaw = ''] = unsigned.split('.');

  const intFormatted = BigInt(intPartRaw).toLocaleString('en-IN');
  const fracPart = fractionDigits > 0
    ? fracPartRaw.padEnd(fractionDigits, '0').slice(0, fractionDigits)
    : '';

  return `${negative ? '-' : ''}${intFormatted}${fracPart ? `.${fracPart}` : ''}`;
}
