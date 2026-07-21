import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../lib/axios';
import { useAuthStore } from '../store/authStore';
import type { AuthResponseData, LoginPayload, RegisterPayload, User } from '../types/auth.types';

// useMutation is for anything that CHANGES data on the server (POST/PUT/
// DELETE) - login, register, logout. It gives us loading/error state and
// an onSuccess hook, without us hand-rolling isLoading/error useState pairs.
export function useLogin() {
  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const res = await api.post<{ data: AuthResponseData }>('/auth/login', payload);
      return res.data.data;
    },
    onSuccess: (data) => {
      useAuthStore.getState().setAuth(data.user, data.accessToken);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const res = await api.post<{ data: AuthResponseData }>('/auth/register', payload);
      return res.data.data;
    },
    onSuccess: (data) => {
      useAuthStore.getState().setAuth(data.user, data.accessToken);
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => useAuthStore.getState().clearAuth(),
  });
}

// useQuery is for FETCHING data. Used by ProtectedRoute to check "is there
// a valid session at all?" on first load of the app (e.g. after a hard
// refresh, when the in-memory access token has been wiped and we need to
// silently re-establish the session from the refresh-token cookie via the
// axios 401 interceptor).
export function useCurrentUser() {
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const res = await api.get<{ data: User }>('/auth/me');
      return res.data.data;
    },
    retry: false, // don't retry a genuinely logged-out state
  });
}