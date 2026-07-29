import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import * as authApi from '@/lib/api/auth';
import { apiClient } from '@/lib/api/client';
import { sessionStore } from '@/lib/api/session-store';
import type { AuthSession, User } from '@/lib/api/types';

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  isRestoring: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (displayName: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const applySession = useCallback(async (session: AuthSession) => {
    apiClient.setAccessToken(session.accessToken);
    await sessionStore.setRefreshToken(session.refreshToken);
    setUser(session.user);
    setAccessToken(session.accessToken);
  }, []);

  const clearSession = useCallback(async () => {
    apiClient.setAccessToken(null);
    await sessionStore.clear();
    setUser(null);
    setAccessToken(null);
  }, []);

  useEffect(() => {
    apiClient.configureSessionListeners({
      onSessionRefreshed: (session) => {
        setUser(session.user);
        setAccessToken(session.accessToken);
      },
      onSessionInvalid: () => {
        setUser(null);
        setAccessToken(null);
      },
    });
    return () => apiClient.configureSessionListeners({});
  }, []);

  // Restore the persisted refresh token once, rotating it before exposing an authenticated state.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const refreshToken = await sessionStore.getRefreshToken();
        if (!refreshToken) return;
        const session = await authApi.refresh(refreshToken);
        if (!cancelled) await applySession(session);
      } catch {
        if (!cancelled) await clearSession();
      } finally {
        if (!cancelled) setIsRestoring(false);
      }
    })();
    return () => { cancelled = true; };
  }, [applySession, clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    await applySession(await authApi.login(email, password));
  }, [applySession]);

  const register = useCallback(async (email: string, password: string, displayName: string) => {
    await applySession(await authApi.register(email, password, displayName));
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(async (displayName: string) => {
    await authApi.updateProfile(displayName);
    setUser((current) => (current ? { ...current, displayName: displayName.trim() } : current));
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await authApi.changePassword(currentPassword, newPassword);
  }, []);

  const deleteAccount = useCallback(async () => {
    try {
      await authApi.deleteAccount();
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    accessToken,
    isRestoring,
    isAuthenticated: Boolean(user && accessToken),
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    deleteAccount,
  }), [user, accessToken, isRestoring, login, register, logout, updateProfile, changePassword, deleteAccount]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé sous AuthProvider.');
  return ctx;
}
