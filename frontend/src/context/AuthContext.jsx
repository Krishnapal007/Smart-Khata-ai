import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints.js';
import { setUnauthorizedHandler } from '../services/api.js';

const AuthContext = createContext(null);

function readToken() {
  return localStorage.getItem('skai_token') || sessionStorage.getItem('skai_token');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('skai_token');
    sessionStorage.removeItem('skai_token');
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => clearSession());
  }, [clearSession]);

  useEffect(() => {
    const token = readToken();
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then((res) => setUser({ ...res.data.user, customerId: res.data.customerId }))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, [clearSession]);

  const loginAsAdmin = useCallback(async ({ email, password, remember }) => {
    const res = await authApi.adminLogin({ email, password, remember });
    const token = res.data?.token || res.token;
    (remember ? localStorage : sessionStorage).setItem('skai_token', token);
    const u = res.data?.user || res.user;
    setUser(u);
    return u;
  }, []);

  const loginAsCustomer = useCallback(async ({ identifier, password, remember }) => {
    const res = await authApi.customerLogin({ identifier, password, remember });
    const token = res.data?.token || res.token;
    (remember ? localStorage : sessionStorage).setItem('skai_token', token);
    // Fetch /auth/me to also resolve the linked CustomerProfile id (needed for statement/self-service routes).
    const me = await authApi.me();
    const fullUser = { ...me.data.user, customerId: me.data.customerId, customerProfile: me.data.customerProfile };
    setUser(fullUser);
    return fullUser;
  }, []);

  const login = useCallback(async ({ identifier, email, phone, password, remember }) => {
    const res = await authApi.login({ identifier: identifier || email || phone, password, remember });
    const token = res.data?.token || res.token;
    (remember ? localStorage : sessionStorage).setItem('skai_token', token);
    const me = await authApi.me();
    const fullUser = { ...me.data.user, customerId: me.data.customerId, customerProfile: me.data.customerProfile };
    setUser(fullUser);
    return fullUser;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authApi.register(data);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* ignore */ }
    clearSession();
  }, [clearSession]);

  const refreshMe = useCallback(async () => {
    const res = await authApi.me();
    const fullUser = { ...res.data.user, customerId: res.data.customerId, customerProfile: res.data.customerProfile };
    setUser(fullUser);
    return fullUser;
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, login, loginAsAdmin, loginAsCustomer, register, logout, refreshMe, isAuthenticated: Boolean(user) }),
    [user, loading, login, loginAsAdmin, loginAsCustomer, register, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
