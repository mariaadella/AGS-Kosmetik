import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

export type AdminAuthStatus = 'loading' | 'unauthenticated' | 'unauthorized' | 'authorized';

export interface AdminUserInfo {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  role: string;
}

interface AdminAuthContextValue {
  authStatus: AdminAuthStatus;
  adminUser: AdminUserInfo | null;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus>('loading');
  const [adminUser, setAdminUser] = useState<AdminUserInfo | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const verifyBackendUser = useCallback(async (user: User | null) => {
    if (!user) {
      setAdminUser(null);
      setAuthStatus('unauthenticated');
      return;
    }

    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setAdminUser(null);
        setAuthStatus('unauthenticated');
        setAuthError(errData.error || 'Gagal memverifikasi sesi login.');
        return;
      }

      const data = await res.json();
      const dbUser: AdminUserInfo | undefined = data.user;
      setAdminUser(dbUser || null);

      if (dbUser && dbUser.role === 'admin') {
        setAuthStatus('authorized');
        setAuthError(null);
      } else {
        setAuthStatus('unauthorized');
      }
    } catch {
      setAdminUser(null);
      setAuthStatus('unauthenticated');
      setAuthError('Tidak dapat terhubung ke server autentikasi.');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthStatus('loading');
      void verifyBackendUser(user);
    });
    return () => unsubscribe();
  }, [verifyBackendUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await verifyBackendUser(cred.user);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr?.code === 'auth/popup-closed-by-user') {
        setAuthError('Proses login dibatalkan sebelum selesai.');
      } else {
        setAuthError('Gagal masuk menggunakan akun Google. Silakan coba lagi.');
      }
    } finally {
      setSigningIn(false);
    }
  }, [verifyBackendUser]);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setFirebaseUser(null);
    setAdminUser(null);
    setAuthStatus('unauthenticated');
  }, []);

  const adminFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const currentUser = auth.currentUser || firebaseUser;
      if (!currentUser) {
        throw new Error('Sesi admin tidak aktif. Silakan login kembali.');
      }
      const token = await currentUser.getIdToken();
      const headers = new Headers(init.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401) {
        setAuthStatus('unauthenticated');
      }
      return res;
    },
    [firebaseUser]
  );

  return (
    <AdminAuthContext.Provider
      value={{
        authStatus,
        adminUser,
        authError,
        signingIn,
        signInWithGoogle,
        logout,
        adminFetch,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
