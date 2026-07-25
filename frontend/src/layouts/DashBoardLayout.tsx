import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLogout, useLogoutAllDevices } from '../hooks/useAuthQueries';

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard' },
  { label: 'GitHub', to: '/dashboard/github' },
  { label: 'LeetCode', to: '/dashboard/leetcode' },
  { label: 'Codeforces', to: '/dashboard/codeforces' },
  { label: 'AI Coach', to: '/dashboard/coach' },
];

export default function DashboardLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const logoutAll = useLogoutAllDevices();
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) });
  }

  function handleLogoutAll() {
    logoutAll.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) });
  }

  return (
    <div className="grid min-h-screen grid-cols-[220px_1fr] bg-ink-950">
      <aside className="border-r border-ink-700 bg-ink-900 p-6">
        <Link to="/" className="mb-8 block font-mono text-lg font-semibold text-slate-100">
          git<span className="text-signal-500">gud</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-md px-3 py-2 text-sm text-slate-400 transition hover:bg-ink-800 hover:text-slate-100"
            >
              {item.label}
            </Link>
          ))}

          {/* Only rendered for admins - the real enforcement is the
              backend's authorize('ADMIN') middleware; this is just UX. */}
          {user?.role === 'ADMIN' && (
            <Link
              to="/dashboard/admin/users"
              className="rounded-md px-3 py-2 text-sm text-signal-500 transition hover:bg-ink-800"
            >
              Admin · Users
            </Link>
          )}
        </nav>
      </aside>

      <div className="flex flex-col">
        <header className="flex items-center justify-between border-b border-ink-700 px-8 py-4">
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              Signed in as <span className="text-slate-200">{user?.name}</span>
            </span>
            {user && !user.isEmailVerified && (
              <span className="rounded-full bg-signal-500/10 px-2.5 py-1 text-xs font-medium text-signal-500">
                Email not verified
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleLogoutAll}
              disabled={logoutAll.isPending}
              className="text-sm text-slate-500 transition hover:text-slate-300 disabled:opacity-60"
            >
              Log out of all devices
            </button>
            <button
              onClick={handleLogout}
              className="text-sm font-medium text-slate-400 transition hover:text-diffRemove"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="flex-1 p-8">
          {/* Outlet renders whichever nested route matched - DashboardPage
              for "/dashboard", and future analytics pages for its children
              in later phases. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}