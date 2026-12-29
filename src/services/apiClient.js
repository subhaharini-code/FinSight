// Centralized Fetch-based API Client for FinSight (Phase 8C.1)
// Zero extra dependencies. Never logs tokens, passwords, or backend stack traces.

import { API_BASE_URL, DEFAULT_API_TIMEOUT_MS, buildApiUrl } from './apiConfig.js';
import { defaultTokenStore } from './tokenStorage.js';

export class ApiError extends Error {
  constructor(
    message,
    {
      status = 0,
      code = 'API_ERROR',
      fieldErrors = null,
      isNetworkError = false,
      isAborted = false,
      isTimeout = false,
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.isNetworkError = isNetworkError;
    this.isAborted = isAborted;
    this.isTimeout = isTimeout;
    this.isAuthError = status === 401;
  }
}

const DEFAULT_STATUS_MESSAGES = {
  400: 'The request could not be processed. Please check your input.',
  401: 'Your session has expired or is invalid. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This record conflicts with an existing entry.',
  422: 'Please review the highlighted validation errors.',
  500: 'A server error occurred. Please try again later.',
  502: 'The backend service is temporarily unavailable.',
  503: 'The backend service is temporarily unavailable.',
};

/**
 * Extracts safe, readable error messages from FastAPI JSON error bodies.
 * Never exposes stack traces or internal exception dumps.
 */
export function parseFastApiError(status, body) {
  let message = DEFAULT_STATUS_MESSAGES[status] || `Request failed (${status}).`;
  let fieldErrors = null;

  if (body && typeof body === 'object') {
    const { detail } = body;

    if (typeof detail === 'string' && detail.trim()) {
      // Never echo multiline server tracebacks
      const clean = detail.trim();
      message = status >= 500 || clean.includes('Traceback')
        ? DEFAULT_STATUS_MESSAGES[500]
        : clean;
    } else if (Array.isArray(detail) && detail.length > 0) {
      const mapped = {};
      const parts = [];

      detail.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const locArr = Array.isArray(item.loc)
          ? item.loc.filter((seg) => seg !== 'body' && seg !== 'query' && seg !== 'path')
          : [];
        const field = locArr.join('.') || 'request';
        const rawMsg = typeof item.msg === 'string' ? item.msg.replace(/^Value error,\s*/i, '').trim() : 'Invalid value.';
        mapped[field] = rawMsg;
        parts.push(field === 'request' ? rawMsg : `${field}: ${rawMsg}`);
      });

      if (parts.length > 0) {
        fieldErrors = mapped;
        message = parts.slice(0, 3).join(' • ');
        if (parts.length > 3) {
          message += ` (+${parts.length - 3} more)`;
        }
      }
    }
  }

  return { message, fieldErrors };
}

function combineSignals(userSignal, timeoutMs) {
  if (!timeoutMs || timeoutMs <= 0) {
    return { signal: userSignal || undefined, cleanup: () => {}, didTimeout: () => false };
  }

  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onUserAbort = () => controller.abort();
  if (userSignal) {
    if (userSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      userSignal.addEventListener('abort', onUserAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (userSignal) userSignal.removeEventListener('abort', onUserAbort);
    },
    didTimeout: () => timedOut,
  };
}

/**
 * Factory creating a reusable, testable HTTP client bound to a base URL and token store.
 */
export function createApiClient({
  baseUrl = API_BASE_URL,
  tokenStore = defaultTokenStore,
  fetchImpl = (...args) => globalThis.fetch(...args),
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
  onUnauthorized = null,
} = {}) {
  let unauthorizedHandler = onUnauthorized;

  async function request(method, path, options = {}) {
    const {
      body,
      query,
      headers: customHeaders = {},
      auth = true,
      signal: userSignal,
      timeoutMs: reqTimeoutMs = timeoutMs,
      handleUnauthorized = true,
    } = options;

    const url = buildApiUrl(path, query, baseUrl);
    const headers = new Headers(customHeaders);

    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    let payloadBody = undefined;

    if (body !== undefined && body !== null) {
      if (isFormData) {
        payloadBody = body;
      } else if (typeof body === 'string') {
        if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
        payloadBody = body;
      } else {
        if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
        payloadBody = JSON.stringify(body);
      }
    }

    if (auth) {
      const token = tokenStore.getToken();
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    const { signal, cleanup, didTimeout } = combineSignals(userSignal, reqTimeoutMs);

    let response;
    try {
      response = await fetchImpl(url, {
        method: method.toUpperCase(),
        headers,
        body: payloadBody,
        signal,
      });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        if (didTimeout()) {
          throw new ApiError('The request timed out. Please check your connection and try again.', {
            code: 'TIMEOUT',
            isNetworkError: true,
            isTimeout: true,
          });
        }
        throw new ApiError('The request was cancelled.', {
          code: 'ABORTED',
          isAborted: true,
        });
      }
      throw new ApiError(
        'Unable to reach the FinSight backend server. Confirm the API is running and try again.',
        {
          code: 'NETWORK_ERROR',
          isNetworkError: true,
        }
      );
    } finally {
      cleanup();
    }

    // Handle 204 No Content / empty responses cleanly
    if (response.status === 204 || response.status === 205) {
      return null;
    }

    const rawText = await response.text();
    let parsedBody = null;
    if (rawText) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json') || rawText.startsWith('{') || rawText.startsWith('[')) {
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          parsedBody = null;
        }
      }
    }

    if (!response.ok) {
      const { message, fieldErrors } = parseFastApiError(response.status, parsedBody);

      if (response.status === 401 && handleUnauthorized && auth) {
        tokenStore.clearToken();
        if (typeof unauthorizedHandler === 'function') {
          unauthorizedHandler({ status: 401, message });
        }
      }

      throw new ApiError(message, {
        status: response.status,
        code: `HTTP_${response.status}`,
        fieldErrors,
      });
    }

    return parsedBody;
  }

  return {
    baseUrl,
    request,
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    put: (path, body, options) => request('PUT', path, { ...options, body }),
    patch: (path, body, options) => request('PATCH', path, { ...options, body }),
    delete: (path, options) => request('DELETE', path, options),
    setUnauthorizedHandler(fn) {
      unauthorizedHandler = typeof fn === 'function' ? fn : null;
    },
  };
}

export const apiClient = createApiClient();
