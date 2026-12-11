'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Organization, User } from '@/types';

interface AuthState {
  user: User | null;
  organization: Organization | null;
  accessToken: string | null;
  refreshToken: string | null;
  hydrated: boolean;
  setAuth: (payload: {
    user: User;
    organization: Organization | null;
    accessToken: string;
    refreshToken: string;
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setOrganization: (org: Organization) => void;
  clearAuth: () => void;
  setHydrated: (hydrated: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      organization: null,
      accessToken: null,
      refreshToken: null,
      hydrated: false,
      setAuth: (payload) =>
        set({
          user: payload.user,
          organization: payload.organization,
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
        }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setOrganization: (organization) => set({ organization }),
      clearAuth: () =>
        set({
          user: null,
          organization: null,
          accessToken: null,
          refreshToken: null,
        }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'eventflow-auth',
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
