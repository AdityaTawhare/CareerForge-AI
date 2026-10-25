import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatar: string | null;
  role: 'student' | 'mentor' | 'admin';
  isEmailVerified: boolean;
  isOnboarded: boolean;
  preferences: {
    theme: 'light' | 'dark' | 'system';
    language: string;
    reduceMotion: boolean;
  };
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  clearError: () => void;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

const API = '/api';

const apiFetch = async (path: string, options?: RequestInit) => {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include', // send httpOnly cookies
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data: any = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      const text = await res.text();
      data = text ? { message: text } : null;
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    throw new Error(data?.message || `Request failed with status ${res.status}`);
  }
  return data || {};
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>()(
  persist(
    (set, _get) => ({
      user: null,
      isLoading: false,
      error: null,

      setUser: (user) => set({ user }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      clearError: () => set({ error: null }),

      fetchMe: async () => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await apiFetch('/auth/me');
          set({ user: data.user, isLoading: false });
        } catch {
          set({ user: null, isLoading: false });
        }
      },

      logout: async () => {
        try {
          await apiFetch('/auth/logout', { method: 'POST' });
        } finally {
          set({ user: null, error: null });
        }
      },
    }),
    {
      name: 'cf-auth',
      // Only persist non-sensitive user info; tokens stay in httpOnly cookies
      partialize: (state) => ({ user: state.user }),
    }
  )
);

// ─── Convenience exports ──────────────────────────────────────────────────────

/** Auth API calls (usable outside React components) */
export const authApi = {
  signup: async (body: { firstName: string; lastName: string; email: string; password: string }) => {
    const { data } = await apiFetch('/auth/signup', { method: 'POST', body: JSON.stringify(body) });
    return data.user as User;
  },

  login: async (body: { email: string; password: string }) => {
    const { data } = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) });
    return data.user as User;
  },

  refresh: async () => {
    const { data } = await apiFetch('/auth/refresh', { method: 'POST' });
    return data.user as User;
  },

  submitOnboarding: async (body: Record<string, unknown>) => {
    await apiFetch('/users/onboarding', { method: 'POST', body: JSON.stringify(body) });
  },

  updateProfile: async (body: Record<string, unknown>) => {
    const { data } = await apiFetch('/users/profile', { method: 'PUT', body: JSON.stringify(body) });
    return data.user as User;
  },

  changePassword: async (body: { currentPassword: string; newPassword: string }) => {
    await apiFetch('/users/change-password', { method: 'PUT', body: JSON.stringify(body) });
  },

  deleteAccount: async () => {
    await apiFetch('/users/me', { method: 'DELETE' });
  },
};
