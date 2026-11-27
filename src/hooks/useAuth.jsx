import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, adminAuthApi } from '../services/endpoints';
import {
  getAccessToken,
  getAuthScope,
  hasStoredSessionHint,
  refreshAccessToken,
  setAuthSession,
} from '../services/api';

const AuthContext = createContext(null);

let activeHydrationPromise = null;

async function restoreSessionOnce() {
  if (getAccessToken()) {
    const scope = getAuthScope();
    const res = scope === 'admin' ? await adminAuthApi.me() : await authApi.me();
    return res.data?.user || res.data || null;
  }

  const refreshRes = await refreshAccessToken();
  if (refreshRes?.data?.user) {
    return refreshRes.data.user;
  }
  const scope = getAuthScope();
  const res = scope === 'admin' ? await adminAuthApi.me() : await authApi.me();
  return res.data?.user || res.data || null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    if (!hasStoredSessionHint()) {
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
      if (status === 401 || status === 403 || !status) {
        if (status === 401 || status === 403) {
          setAuthSession(null, 'user');
        }
        setUser(null);
      }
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
    setAuthSession(null, 'user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
