import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { useLogout } from '../hooks/useAuthQueries';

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
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) });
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
        </nav>
      </aside>

      <div className="flex flex-col">
        <header className="flex items-center justify-between border-b border-ink-700 px-8 py-4">
          <span className="text-sm text-slate-500">
            Signed in as <span className="text-slate-200">{user?.name}</span>
          </span>
          <button
            onClick={handleLogout}
            className="text-sm font-medium text-slate-400 transition hover:text-diffRemove"
          >
            Log out
          </button>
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