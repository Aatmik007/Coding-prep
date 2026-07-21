import { create } from 'zustand';
import type { User } from '../types/auth.types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, accessToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  clearAuth: () => void;
}

// Why Zustand here and not React Query: the access token and current user
// are CLIENT state (who is currently using this browser tab), not SERVER
// state fetched from an endpoint we'd want to cache/refetch. React Query
// is used instead for actual server data (login/register mutations,
// `/me` query). This store deliberately does NOT persist to localStorage:
// the access token lives only in memory, so a page refresh clears it and
// the axios interceptor (see lib/axios.ts) silently re-fetches a new one
// from the refresh-token cookie. This keeps the access token out of any
// browser storage an XSS payload could read.
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,

  setAuth: (user, accessToken) => set({ user, accessToken, isAuthenticated: true }),
  setAccessToken: (accessToken) => set({ accessToken }),
  clearAuth: () => set({ user: null, accessToken: null, isAuthenticated: false }),
}));