import { useQuery } from '@tanstack/react-query';
import api from '../lib/axios';
import type { User } from '../types/auth.types';

// Calls GET /api/v1/admin/users, which the backend protects with
// authenticate + authorize('ADMIN') (see backend/src/routes/admin.routes.js).
// If a non-admin's access token were ever used here directly against the
// API, the backend would reject it with 403 regardless of what this page
// does - RequireRole (see router/RequireRole.tsx) just avoids rendering
// this page's UI for a user who could never successfully load its data.
export default function AdminUsersPage() {
  const { data: users, isLoading, isError } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await api.get<{ data: User[] }>('/admin/users');
      return res.data.data;
    },
  });

  return (
    <div>
      <h1 className="font-mono text-2xl font-semibold text-slate-50">All users</h1>
      <p className="mt-2 text-sm text-slate-500">Admin-only view of every registered account.</p>

      {isLoading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {isError && <p className="mt-6 text-sm text-diffRemove">Failed to load users.</p>}

      {users && (
        <div className="mt-6 overflow-hidden rounded-lg border border-ink-700">
          <table className="w-full text-left text-sm">
            <thead className="bg-ink-900 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Verified</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-ink-700 text-slate-300">
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">{u.role}</td>
                  <td className="px-4 py-3">{u.isEmailVerified ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}