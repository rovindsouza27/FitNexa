import { create } from 'zustand';
import type { AuthUser } from '@/types/auth.types';
import {
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
} from '@/utils/secureStorage';

const TOKEN_KEY = 'fitcore_access_token';
const USER_KEY = 'fitcore_auth_user';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  clearSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isHydrated: false,

  hydrate: async () => {
    try {
      const [token, rawUser] = await Promise.all([
        getSecureItem(TOKEN_KEY),
        getSecureItem(USER_KEY),
      ]);
      const user = rawUser ? (JSON.parse(rawUser) as AuthUser) : null;
      set({ token, user, isHydrated: true });
    } catch {
      set({ token: null, user: null, isHydrated: true });
    }
  },

  setSession: async (token, user) => {
    await Promise.all([
      setSecureItem(TOKEN_KEY, token),
      setSecureItem(USER_KEY, JSON.stringify(user)),
    ]);
    set({ token, user });
  },

  clearSession: async () => {
    await Promise.all([
      deleteSecureItem(TOKEN_KEY),
      deleteSecureItem(USER_KEY),
    ]);
    set({ token: null, user: null });
  },
}));

