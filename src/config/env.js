const rawBackendUrl = (import.meta.env.VITE_BACKEND_URL || 'https://lch-backend.onrender.com').trim();
const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
const rawAppUrl = (import.meta.env.VITE_APP_URL || '').trim();
const isProd = Boolean(import.meta.env.PROD);
const isDev = Boolean(import.meta.env.DEV);

const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isLocalProxyHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
const isVercelProxyHost = hostname.endsWith('.vercel.app');

function resolveBackendUrl() {
  if (isDev || isLocalProxyHost || isVercelProxyHost) {
    return '';
  }
  return rawBackendUrl.replace(/\/+$/, '');
}

function resolveApiBaseUrl() {
  if (isDev || isLocalProxyHost || isVercelProxyHost) {
    return '/api/v1';
  }

  if (!rawApiBase) {
    if (isProd) {
      throw new Error('VITE_API_BASE_URL is required in production builds.');
    }
    return `${rawBackendUrl.replace(/\/+$/, '')}/api/v1`;
  }

  if (isProd && rawApiBase.startsWith('http://')) {
    throw new Error('Insecure HTTP API URL is prohibited in production. Use HTTPS.');
  }

  return rawApiBase.replace(/\/+$/, '');
}

export const env = Object.freeze({
  backendUrl: resolveBackendUrl(),
  apiBaseUrl: resolveApiBaseUrl(),
  remoteBackendUrl: rawBackendUrl.replace(/\/+$/, ''),
  appUrl: rawAppUrl || (typeof window !== 'undefined' ? window.location.origin : ''),
  isProd,
  isDev,
  allowedImageKitHosts: ['ik.imagekit.io'],
});
