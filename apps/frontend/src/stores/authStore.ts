/**
 * Auth Store
 *
 * Global state management for authentication using Zustand.
 */

import { create } from 'zustand';
import { authApi } from '../services/api';
import type { User, PlayerStatistics } from '../types';

interface AuthState {
  user: User | null;
  statistics: PlayerStatistics | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  statistics: null,
  isLoading: true,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login(email, password);
      localStorage.setItem('access_token', response.session.accessToken);
      localStorage.setItem('refresh_token', response.session.refreshToken);
      set({ user: response.user as User, isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Login failed',
        isLoading: false,
      });
      throw err;
    }
  },

  register: async (email, password, fullName) => {
    set({ isLoading: true, error: null });
    try {
      await authApi.register(email, password, fullName);
      set({ isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Registration failed',
        isLoading: false,
      });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      set({ user: null, statistics: null });
    }
  },

  loadUser: async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      set({ isLoading: false });
      return;
    }

    try {
      const response = await authApi.getMe();
      set({
        user: response.user as User,
        statistics: response.statistics as PlayerStatistics,
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      set({ user: null, statistics: null, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));

// Initialize auth state on load
useAuthStore.getState().loadUser();
