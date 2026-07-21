import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useCurrentUser } from '../hooks/useAuthQueries';
import { useEffect } from 'react';

// Why this needs a network call, not just "is accessToken truthy":
// the access token lives only in memory (see store/authStore.ts), so on a
// hard page refresh it is gone even though the user may still have a
// valid session via the httpOnly refresh-token cookie. This component
// calls GET /auth/me on mount; if it succeeds, the axios interceptor will
// have transparently refreshed the access token using the cookie. Only if
// that fails do we treat the user as genuinely logged out.
export default function ProtectedRoute() {
  const { data: user, isLoading, isError } = useCurrentUser();
  const setAuth = useAuthStore((s) => s.setAuth);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (user && accessToken) {
      setAuth(user, accessToken);
    }
  }, [user, accessToken, setAuth]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950">
        <p className="font-mono text-sm text-slate-500">Checking your session…</p>
      </div>
    );
  }

  if (isError || !user) {
    return <Navigate to="/login" replace />;
  }

  // Outlet renders the matched child route (DashboardLayout and
  // everything nested under it) only once we know the session is valid.
  return <Outlet />;
}