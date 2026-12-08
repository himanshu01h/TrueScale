import React, { createContext, useCallback, useContext, useState } from 'react';
import type { PortalUser, PortalView, UserRole } from '../types';

interface AuthContextValue {
  user: PortalUser | null;
  token: string | null;
  view: PortalView;
  verifyCertParam: string | null;
  trackAppParam: string | null;
  navigate: (nextView: PortalView, opts?: { cert?: string; app?: string }) => void;
  setAuthSession: (token: string, user: PortalUser) => void;
  updateUser: (user: PortalUser) => void;
  logoutToHome: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleToDashboardView(role: UserRole): PortalView {
  switch (role) {
    case 'lmo':
      return 'dashboard-lmo';
    case 'gatc':
      return 'dashboard-gatc';
    case 'admin':
      return 'dashboard-admin';
    case 'user':
    default:
      return 'dashboard-user';
  }
}

function parseInitialLocation(): {
  view: PortalView;
  cert: string | null;
  app: string | null;
} {
  if (typeof window === 'undefined') {
    return { view: 'home', cert: null, app: null };
  }
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view') as PortalView | null;
  const cert = params.get('cert');
  const app = params.get('app');

  if (v === 'verify' || cert) return { view: 'verify', cert, app };
  if (v === 'track' || app) return { view: 'track', cert, app };
  if (
    v === 'about' ||
    v === 'login' ||
    v === 'signup' ||
    v === 'stakeholder-register' ||
    v === 'docs'
  ) {
    return { view: v, cert, app };
  }
  return { view: 'home', cert: null, app: null };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initial = parseInitialLocation();
  // Token & user strictly held in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PortalUser | null>(null);
  const [view, setView] = useState<PortalView>(initial.view);
  const [verifyCertParam, setVerifyCertParam] = useState<string | null>(initial.cert);
  const [trackAppParam, setTrackAppParam] = useState<string | null>(initial.app);

  const navigate = useCallback(
    (nextView: PortalView, opts?: { cert?: string; app?: string }) => {
      if (opts?.cert !== undefined) setVerifyCertParam(opts.cert);
      if (opts?.app !== undefined) setTrackAppParam(opts.app);
      setView(nextView);

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams();
        if (nextView !== 'home') params.set('view', nextView);
        if (nextView === 'verify' && opts?.cert) params.set('cert', opts.cert);
        if (nextView === 'track' && opts?.app) params.set('app', opts.app);
        const query = params.toString();
        const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
        window.history.replaceState(null, '', nextUrl);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const setAuthSession = useCallback(
    (newToken: string, newUser: PortalUser) => {
      setToken(newToken);
      setUser(newUser);
      navigate(roleToDashboardView(newUser.role));
    },
    [navigate]
  );

  const updateUser = useCallback((updatedUser: PortalUser) => {
    setUser(updatedUser);
  }, []);

  const logoutToHome = useCallback(async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors during logout cleanup
      }
    }
    setToken(null);
    setUser(null);
    navigate('home');
  }, [token, navigate]);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, init?: RequestInit): Promise<T> => {
      const headers = new Headers(init?.headers || {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const response = await fetch(url, { ...init, headers });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`);
      }
      return data as T;
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        view,
        verifyCertParam,
        trackAppParam,
        navigate,
        setAuthSession,
        updateUser,
        logoutToHome,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
