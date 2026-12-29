// Reusable React Authentication Context Provider (Phase 8C.1)
// Integrates cleanly without modifying existing pages, layouts, or localStorage data.

import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '../services/apiClient.js';
import { authService } from '../services/authService.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children, service = authService, client = apiClient }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const initializedRef = useRef(false);

  const clearError = useCallback(() => setError(null), []);

  const logout = useCallback(() => {
    service.logout();
    setUser(null);
    setError(null);
  }, [service]);

  const refreshUser = useCallback(
    async ({ signal } = {}) => {
      if (!service.hasToken()) {
        setUser(null);
        return null;
      }

      try {
        const current = await service.getCurrentUser({ signal });
        setUser(current || null);
        setError(null);
        return current || null;
      } catch (err) {
        if (err?.isAborted) return null;
        if (err?.status === 401) {
          // Invalid or expired JWT — token already cleared by apiClient
          service.logout();
          setUser(null);
          setError(null);
          return null;
        }
        // Network error / backend offline: keep stored token, surface error without redirecting
        setError(err?.message || 'Unable to verify session right now.');
        return null;
      }
    },
    [service]
  );

  // Register global 401 cleanup handler on apiClient
  useEffect(() => {
    if (!client || typeof client.setUnauthorizedHandler !== 'function') return undefined;
    client.setUnauthorizedHandler(() => {
      setUser(null);
      setError(null);
    });
    return () => {
      client.setUnauthorizedHandler(null);
    };
  }, [client]);

  // Run initialization ONCE (guards against React 18 StrictMode double effect)
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let active = true;
    const init = async () => {
      if (!service.hasToken()) {
        if (active) setIsInitializing(false);
        return;
      }
      await refreshUser();
      if (active) setIsInitializing(false);
    };
    init();

    return () => {
      active = false;
    };
  }, [refreshUser, service]);

  const login = useCallback(
    async (credentials) => {
      setIsLoading(true);
      setError(null);
      try {
        const session = await service.login(credentials);
        setUser(session.user || null);
        return session;
      } catch (err) {
        setError(err?.message || 'Sign-in failed. Please check your credentials.');
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service]
  );

  const register = useCallback(
    async (payload) => {
      setIsLoading(true);
      setError(null);
      try {
        return await service.register(payload);
      } catch (err) {
        setError(err?.message || 'Registration failed. Please review your details.');
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [service]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      isLoading,
      error,
      login,
      register,
      logout,
      refreshUser,
      clearError,
    }),
    [user, isInitializing, isLoading, error, login, register, logout, refreshUser, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
