import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, adminAuthApi } from '../services/endpoints';
import {
  getAccessToken,
  getAuthScope,
  getStoredTabSession,
  hasStoredSessionHint,
  refreshAccessToken,
  restoreStoredTabToken,
  setAuthSession,
} from '../services/api';

const AuthContext = createContext(null);

let activeHydrationPromise = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const REVOKED_SESSION_CODES = new Set([
  'TOKEN_REUSE_DETECTED',
  'ACCOUNT_INACTIVE',
  'ACCOUNT_LOCKED',
]);

function isTransientAuthError(err) {
  const status = err?.response?.status;
  return !status || status === 408 || status === 429 || status >= 500;
}

async function tryRefreshWithScope(scope) {
  const res = await refreshAccessToken(scope);
  if (res?.data?.user) {
    return res.data.user;
  }
  const meRes = scope === 'admin' ? await adminAuthApi.me() : await authApi.me();
  return meRes.data?.user || meRes.data || null;
}

async function tryFallbackTabSession() {
  const stored = getStoredTabSession();
  if (!stored?.token) return null;

  restoreStoredTabToken(stored.token, stored.scope);
  try {
    const meRes =
      stored.scope === 'admin'
        ? await adminAuthApi.me({ _skipAuthRefresh: true })
        : await authApi.me({ _skipAuthRefresh: true });
    const resolvedUser = meRes.data?.user || meRes.data || null;
    if (resolvedUser) {
      setAuthSession(stored.token, stored.scope);
      return resolvedUser;
    }
  } catch (err) {
    const status = err?.response?.status;
    if (status === 401 || status === 403) {
      setAuthSession(null);
      return null;
    }
    throw err;
  }
  return null;
}

async function restoreSessionOnce() {
  if (getAccessToken()) {
    const scope = getAuthScope();
    const res = scope === 'admin' ? await adminAuthApi.me() : await authApi.me();
    return res.data?.user || res.data || null;
  }

  const primaryScope = getAuthScope();
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await tryRefreshWithScope(primaryScope);
    } catch (err) {
      const status = err?.response?.status;
      const errCode = err?.response?.data?.error?.code;

      if (REVOKED_SESSION_CODES.has(errCode)) {
        throw err;
      }

      // On auth failure on stored scope, check whether an active session cookie exists in the alternate portal scope
      if ((status === 401 || status === 403) && attempt === 1) {
        const alternateScope = primaryScope === 'admin' ? 'user' : 'admin';
        try {
          return await tryRefreshWithScope(alternateScope);
        } catch (altErr) {
          const altStatus = altErr?.response?.status;
          const altCode = altErr?.response?.data?.error?.code;
          if (REVOKED_SESSION_CODES.has(altCode)) {
            throw altErr;
          }
          if (altStatus === 401 || altStatus === 403) {
            const tabUser = await tryFallbackTabSession();
            if (tabUser) return tabUser;
            throw err;
          }
          if (isTransientAuthError(altErr) && attempt < maxAttempts) {
            await sleep(750 * attempt);
            continue;
          }
          throw altErr;
        }
      }

      if ((status === 401 || status === 403) && attempt > 1) {
        const tabUser = await tryFallbackTabSession();
        if (tabUser) return tabUser;
      }

      if (isTransientAuthError(err) && attempt < maxAttempts) {
        await sleep(750 * attempt);
        continue;
      }

      throw err;
    }
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    if (!hasStoredSessionHint() && !getStoredTabSession()) {
      setLoading(false);
      return;
    }

    try {
      if (!activeHydrationPromise) {
        activeHydrationPromise = restoreSessionOnce().finally(() => {
          activeHydrationPromise = null;
        });
      }
      const resolvedUser = await activeHydrationPromise;
      setUser(resolvedUser);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setAuthSession(null);
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const login = async (email, password, isAdmin = false) => {
    const res = isAdmin
      ? await adminAuthApi.login({ email, password })
      : await authApi.login({ email, password });
    const payload = res.data;
    if (payload?.accessToken) {
      setAuthSession(payload.accessToken, isAdmin ? 'admin' : 'user');
      const resolvedUser = payload.user || payload.admin;
      setUser(resolvedUser);
      return resolvedUser;
    }
    throw new Error('Authentication failed');
  };

  const logout = async () => {
    try {
      if (getAuthScope() === 'admin') await adminAuthApi.logout();
      else await authApi.logout();
    } catch {
    }
    setAuthSession(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser, refreshSession: hydrate }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
