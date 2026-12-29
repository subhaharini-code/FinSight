// Backend & PostgreSQL Health Status Service (Phase 8C.1)
// Calls GET /api/health and accurately distinguishes:
//   - 'available'            (API ok + database connected)
//   - 'database_disconnected'(API reachable + database disconnected/degraded)
//   - 'unavailable'          (network failure, timeout, or non-OK HTTP status)
// Never reports a fake success state.

import { apiClient } from './apiClient.js';

export const HEALTH_STATUS = {
  AVAILABLE: 'available',
  DATABASE_DISCONNECTED: 'database_disconnected',
  UNAVAILABLE: 'unavailable',
};

export function createHealthApi(client = apiClient) {
  return {
    async checkBackendHealth({ signal, timeoutMs = 5000 } = {}) {
      try {
        const data = await client.get('/api/health', {
          auth: false,
          handleUnauthorized: false,
          signal,
          timeoutMs,
        });

        const isObject = data && typeof data === 'object';
        const databaseConnected = isObject ? Boolean(data.database_connected) : false;
        const apiOk = isObject && data.status === 'ok';

        if (apiOk && databaseConnected) {
          return {
            status: HEALTH_STATUS.AVAILABLE,
            backendAvailable: true,
            databaseConnected: true,
            databaseDialect: data.database_dialect || null,
            version: data.version || null,
            timestamp: data.timestamp || null,
            message: 'Backend API and database are online.',
          };
        }

        return {
          status: HEALTH_STATUS.DATABASE_DISCONNECTED,
          backendAvailable: true,
          databaseConnected: false,
          databaseDialect: isObject ? data.database_dialect || null : null,
          version: isObject ? data.version || null : null,
          timestamp: isObject ? data.timestamp || null : null,
          message: 'Backend API is reachable, but the database is disconnected.',
        };
      } catch (err) {
        return {
          status: HEALTH_STATUS.UNAVAILABLE,
          backendAvailable: false,
          databaseConnected: false,
          databaseDialect: null,
          version: null,
          timestamp: null,
          message: err?.message || 'Backend API is currently unavailable.',
        };
      }
    },
  };
}

export const healthApi = createHealthApi();
export const checkBackendHealth = (options) => healthApi.checkBackendHealth(options);
