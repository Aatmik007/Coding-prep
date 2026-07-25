import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  // Required so the browser sends/receives the httpOnly refreshToken
  // cookie on cross-origin requests to the backend.
  withCredentials: true,
});

// Reads a cookie's value by name. Used to pull the (non-httpOnly)
// csrfToken cookie so it can be echoed back as a header - see the
// backend's middlewares/csrf.js for the full double-submit explanation.
function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// Request interceptor: attach the current in-memory access token to every
// outgoing request, matching what backend/middlewares/authenticate.js
// expects (`Authorization: Bearer <token>`). Also attach the CSRF token
// header on the two endpoints that are cookie-authenticated
// (/auth/refresh, /auth/logout) - harmless to send it elsewhere since the
// backend only checks it on those routes.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.url?.includes('/auth/refresh') || config.url?.includes('/auth/logout')) {
    const csrfToken = getCookie('csrfToken');
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }

  return config;
});

let refreshPromise: Promise<string> | null = null;

// Response interceptor: if any request comes back 401 (access token
// expired or missing), attempt exactly one silent refresh using the
// httpOnly cookie, then retry the original request with the new token.
// `refreshPromise` deduplicates concurrent refreshes - if five requests
// all 401 at once, only one /refresh call is made and the other four wait
// on the same promise instead of racing each other.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post('/auth/refresh')
            .then((res) => {
              const newToken = res.data.data.accessToken;
              useAuthStore.getState().setAccessToken(newToken);
              return newToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh itself failed -> the session is truly over, e.g. the
        // refresh token was revoked or expired. Clear local state so the
        // UI falls back to the logged-out experience.
        useAuthStore.getState().clearAuth();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;