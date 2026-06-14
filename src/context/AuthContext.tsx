'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { STORAGE_KEY_TOKEN, STORAGE_KEY_USER } from '@/lib/config/app';
import { MESSAGES } from '@/lib/config/labels';

interface User {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'sales';
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getStoredAuth() {
  if (typeof window === 'undefined') return { token: null, user: null };
  const storedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
  const storedUser = localStorage.getItem(STORAGE_KEY_USER);
  if (storedToken && storedUser) {
    try {
      return { token: storedToken, user: JSON.parse(storedUser) };
    } catch {
      return { token: null, user: null };
    }
  }
  return { token: null, user: null };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState(() => getStoredAuth());
  const [loading, setLoading] = useState(true);

  const user = authState.user;
  const token = authState.token;

  // Validate stored token on mount
  useEffect(() => {
    const storedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
    if (!storedToken) {
      // Schedule outside synchronous effect body to avoid cascading renders
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((res) => {
        if (res.ok) {
          return res.json();
        }
        // Token is invalid or expired — clear auth state
        throw new Error(MESSAGES.invalidToken);
      })
      .then((data) => {
        const userData = { ...data.user, _id: data.user.id || data.user._id };
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
        setAuthState({ token: storedToken, user: userData });
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        localStorage.removeItem(STORAGE_KEY_USER);
        setAuthState({ token: null, user: null });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || MESSAGES.loginFailed);
    // Ensure both id and _id are available
    const userData = { ...data.user, _id: data.user.id || data.user._id };
    localStorage.setItem(STORAGE_KEY_TOKEN, data.token);
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(userData));
    setAuthState({ token: data.token, user: userData });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_USER);
    setAuthState({ token: null, user: null });
  }, []);

  const contextValue = useMemo(
    () => ({ user, token, loading, login, logout }),
    [user, token, loading, login, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
