const RAW_ENV_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

const isLocalHostOrigin =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const isLocalTargetUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(
  RAW_ENV_API_BASE_URL
);

// Only allow localhost API fallback when running locally; prevent deployed production builds
// from silently calling localhost on end-user machines.
const API_BASE_URL =
  RAW_ENV_API_BASE_URL && (isLocalHostOrigin || import.meta.env.DEV || !isLocalTargetUrl)
    ? RAW_ENV_API_BASE_URL
    : import.meta.env.DEV || isLocalHostOrigin
      ? 'http://localhost:5000/api'
      : '';

const TOKEN_STORAGE_KEY = 'marketpulse_auth_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  try {
    return (
      localStorage.getItem(TOKEN_STORAGE_KEY) ||
      sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export function setStoredToken(token, remember = true) {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    if (!token) return;
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota/privacy mode failures
  }
}

export function clearStoredToken() {
  setStoredToken(null);
}

export function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}

export class ApiClientError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Centralized fetch wrapper for MarketPulse backend APIs.
 * Automatically attaches Bearer JWT when available and normalizes HTTP/network errors.
 */
export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    rawBody = false,
    headers = {},
    auth = true,
    skipUnauthorizedHandler = false,
  } = options;

  if (!API_BASE_URL) {
    throw new ApiClientError(
      'Backend API URL is not configured for production. Set VITE_API_BASE_URL in Netlify and trigger a new build.',
      0
    );
  }

  const requestHeaders = { ...headers };
  if (body !== undefined && !rawBody && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? (rawBody ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the server. Please check that the backend is running.',
      0
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const message = data?.message || `Request failed with status ${response.status}.`;
    throw new ApiClientError(message, response.status, data?.details || null);
  }

  return data;
}

export const apiClient = {
  get: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'GET' }),
  post: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'POST', body }),
  put: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'PUT', body }),
  patch: (endpoint, body, options) => apiRequest(endpoint, { ...options, method: 'PATCH', body }),
  delete: (endpoint, options) => apiRequest(endpoint, { ...options, method: 'DELETE' }),
};
