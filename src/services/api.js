import axios from 'axios';
import { env } from '../config/env';

const TAB_TOKEN_KEY = 'lch_tab_token';
const TAB_SCOPE_KEY = 'lch_tab_scope';

let accessToken = null;
let authScope =
  typeof window !== 'undefined' && localStorage.getItem('lch_auth_scope') === 'admin'
    ? 'admin'
    : 'user';
let isBackendOffline = false;
const offlineListeners = new Set();

if (typeof window !== 'undefined') {
  localStorage.removeItem('lch_access_token');
  localStorage.removeItem('lch_demo_user');
  sessionStorage.removeItem('lch_demo_user');
  sessionStorage.removeItem('lch_has_session');
  sessionStorage.removeItem('lch_auth_scope');
}

export function setAuthSession(token, scope) {
  accessToken = token || null;
  if (scope === 'admin' || scope === 'user') {
    authScope = scope;
  }
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('lch_has_session', '1');
    localStorage.setItem('lch_auth_scope', authScope);
    try {
      sessionStorage.setItem(TAB_TOKEN_KEY, token);
      sessionStorage.setItem(TAB_SCOPE_KEY, authScope);
    } catch {
    }
  } else {
    localStorage.removeItem('lch_has_session');
    localStorage.removeItem('lch_auth_scope');
    try {
      sessionStorage.removeItem(TAB_TOKEN_KEY);
      sessionStorage.removeItem(TAB_SCOPE_KEY);
    } catch {
    }
  }
}

export function getStoredTabSession() {
  if (typeof window === 'undefined') return null;
  try {
    const token = sessionStorage.getItem(TAB_TOKEN_KEY);
    if (!token) return null;
    const scope = sessionStorage.getItem(TAB_SCOPE_KEY) === 'admin' ? 'admin' : 'user';
    return { token, scope };
  } catch {
    return null;
  }
}

export function restoreStoredTabToken(token, scope) {
  accessToken = token || null;
  if (scope === 'admin' || scope === 'user') {
    authScope = scope;
  }
}

export function getAccessToken() {
  return accessToken;
}

export function getAuthScope() {
  return authScope;
}

export function hasStoredSessionHint() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('lch_has_session') === '1';
}

export function subscribeOfflineMode(listener) {
  offlineListeners.add(listener);
  listener(isBackendOffline);
  return () => offlineListeners.delete(listener);
}

function setOfflineMode(val) {
  if (isBackendOffline !== val) {
    isBackendOffline = val;
    offlineListeners.forEach((fn) => fn(val));
  }
}

export const rootClient = axios.create({
  baseURL: env.backendUrl,
  withCredentials: true,
  timeout: 30000,
});

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const refreshPromises = { user: null, admin: null };

export async function refreshAccessToken(explicitScope) {
  const targetScope = explicitScope === 'admin' || explicitScope === 'user' ? explicitScope : authScope;
  if (!refreshPromises[targetScope]) {
    const refreshUrl = targetScope === 'admin' ? '/admin/auth/refresh' : '/auth/refresh';
    refreshPromises[targetScope] = axios
      .post(`${env.apiBaseUrl}${refreshUrl}`, {}, { withCredentials: true, timeout: 30000 })
      .then((res) => {
        const newToken = res.data?.data?.accessToken;
        if (newToken) {
          setAuthSession(newToken, targetScope);
          setOfflineMode(false);
          return res.data;
        }
        throw new Error('Session refresh unavailable');
      })
      .finally(() => {
        refreshPromises[targetScope] = null;
      });
  }
  return refreshPromises[targetScope];
}

api.interceptors.response.use(
  (response) => {
    setOfflineMode(false);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (!error.response && error.code !== 'ERR_CANCELED') {
      setOfflineMode(true);
    }

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRefresh &&
      !originalRequest.url?.includes('/refresh') &&
      !originalRequest.url?.includes('/login') &&
      !originalRequest.url?.includes('/password')
    ) {
      originalRequest._retry = true;
      try {
        const refreshRes = await refreshAccessToken(authScope);
        const newToken = refreshRes?.data?.accessToken;
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch (refreshErr) {
        const refreshStatus = refreshErr?.response?.status;
        if (refreshStatus === 401 || refreshStatus === 403) {
          setAuthSession(null);
        }
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export async function secureDownload(path, fallbackFilename = 'download', config = {}) {
  try {
    const response = await api.get(path, { ...config, responseType: 'blob' });
    const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
    if (contentType.includes('text/html') || contentType.includes('application/javascript')) {
      throw new Error('Blocked unsafe download content type.');
    }

    const blob = new Blob([response.data], { type: contentType || 'application/octet-stream' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fallbackFilename;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        err.response.data = JSON.parse(text);
      } catch {
        // Ignore non-JSON blob error body
      }
    }
    throw err;
  }
}

export function extractApiError(err, fallback = 'Request could not be completed. Please try again.') {
  const status = err?.response?.status;
  if (status && status >= 500) {
    return fallback;
  }
  const details = err?.response?.data?.error?.details;
  if (Array.isArray(details) && details.length > 0 && details[0]?.message) {
    const firstMsg = String(details[0].message).trim();
    if (firstMsg && firstMsg.length <= 220) {
      return details[0]?.path ? `${details[0].path}: ${firstMsg}` : firstMsg;
    }
  }
  const apiMessage = err?.response?.data?.error?.message || err?.response?.data?.message;
  if (typeof apiMessage === 'string' && apiMessage.trim().length > 0 && apiMessage.length <= 220) {
    return apiMessage;
  }
  return fallback;
}
