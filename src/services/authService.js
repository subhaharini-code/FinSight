// Authentication Service Layer (Phase 8C.1)
// Matches backend endpoints:
//   POST /api/auth/register
//   POST /api/auth/login
//   GET  /api/auth/me
// Never stores passwords or logs JWT tokens.

import { apiClient } from './apiClient.js';
import { defaultTokenStore } from './tokenStorage.js';

export function createAuthService(client = apiClient, tokenStore = defaultTokenStore) {
  return {
    async register({ name, email, password }, options = {}) {
      return client.post(
        '/api/auth/register',
        { name, email, password },
        { ...options, auth: false, handleUnauthorized: false }
      );
    },

    async login({ email, password }, options = {}) {
      const data = await client.post(
        '/api/auth/login',
        { email, password },
        { ...options, auth: false, handleUnauthorized: false }
      );

      if (data && typeof data.access_token === 'string' && data.access_token.trim()) {
        tokenStore.setToken(data.access_token);
      }

      // Deliberately omit raw access_token from returned session summary
      return {
        tokenType: data?.token_type || 'bearer',
        expiresIn: data?.expires_in ?? null,
        user: data?.user || null,
      };
    },

    async getCurrentUser(options = {}) {
      return client.get('/api/auth/me', { ...options, auth: true });
    },

    logout() {
      tokenStore.clearToken();
    },

    hasToken() {
      return tokenStore.hasToken();
    },
  };
}

export const authService = createAuthService();
