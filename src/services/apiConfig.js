// Centralized API base URL and request configuration for FinSight (Phase 8C.1).
// Never store secrets or credentials in VITE_* variables (they ship to the browser).

export const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
export const DEFAULT_API_TIMEOUT_MS = 15000;

function readViteApiBaseUrl() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) {
      return String(import.meta.env.VITE_API_BASE_URL);
    }
  } catch {
    // Non-Vite runtime (e.g., Node.js test scripts)
  }
  return '';
}

/**
 * Validates and normalizes the backend base URL.
 * Supports "/" (or "same-origin") for Nginx reverse-proxied deployments.
 * Rejects non-HTTP(S) schemes and strips trailing slashes.
 */
export function resolveApiBaseUrl(candidate = readViteApiBaseUrl()) {
  const raw = typeof candidate === 'string' ? candidate.trim() : '';
  if (!raw) return DEFAULT_API_BASE_URL;

  // Same-origin mode for containerized Nginx reverse proxy (/api/* -> backend:8000)
  if (raw === '/' || raw.toLowerCase() === 'same-origin') {
    if (typeof window !== 'undefined' && window.location && window.location.origin) {
      return window.location.origin;
    }
    return DEFAULT_API_BASE_URL;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_API_BASE_URL;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export const API_BASE_URL = resolveApiBaseUrl();

/**
 * Safely builds a full request URL with optional query parameters.
 * Omits null, undefined, and empty-string query values.
 */
export function buildApiUrl(path, queryParams = null, baseUrl = API_BASE_URL) {
  const cleanBase = resolveApiBaseUrl(baseUrl);
  const cleanPath = String(path || '').startsWith('/') ? String(path) : `/${String(path || '')}`;
  const url = new URL(`${cleanBase}${cleanPath}`);

  if (queryParams && typeof queryParams === 'object') {
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}
