// Isolated Development Token Storage Abstraction (Phase 8C.1)
//
// SECURITY LIMITATION (IMPORTANT):
// The FinSight FastAPI backend currently issues Bearer JWT access tokens without
// HttpOnly/Secure/SameSite cookie support. This module isolates token persistence in
// one place using localStorage for LOCAL DEVELOPMENT convenience only.
//
// localStorage is readable by any JavaScript executing on the page and is therefore
// NOT production-grade against XSS attacks. Before production deployment, migrate
// authentication to HttpOnly + Secure + SameSite cookies (with CSRF protection)
// and swap this adapter without changing services or React components.

export const TOKEN_STORAGE_KEY = 'finsight_dev_access_token_v1';

function getBrowserStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Storage access denied (e.g., restricted privacy context)
  }
  return null;
}

/**
 * Factory creating a token store backed by a provided storage adapter (or memory fallback).
 * Never logs or exposes token contents.
 */
export function createTokenStore(storage = null, storageKey = TOKEN_STORAGE_KEY) {
  let memoryToken = null;

  const resolveStorage = () => storage || getBrowserStorage();

  return {
    getToken() {
      try {
        const store = resolveStorage();
        if (!store) return memoryToken;
        const val = store.getItem(storageKey);
        return typeof val === 'string' && val.trim() ? val : null;
      } catch {
        return memoryToken;
      }
    },

    setToken(token) {
      const clean = typeof token === 'string' && token.trim() ? token.trim() : null;
      memoryToken = clean;
      try {
        const store = resolveStorage();
        if (!store) return;
        if (clean) store.setItem(storageKey, clean);
        else store.removeItem(storageKey);
      } catch {
        // Fallback already retained in memoryToken
      }
    },

    clearToken() {
      memoryToken = null;
      try {
        const store = resolveStorage();
        if (!store) return;
        store.removeItem(storageKey);
      } catch {
        // No-op
      }
    },

    hasToken() {
      return Boolean(this.getToken());
    },
  };
}

export const defaultTokenStore = createTokenStore();
