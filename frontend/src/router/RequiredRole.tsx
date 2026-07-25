import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import type { User } from '../types/auth.types';

interface RequireRoleProps {
  roles: User['role'][];
}

// This is a UX convenience, NOT the security boundary - the real
// enforcement is the backend's authorize() middleware (see
// backend/src/middlewares/authorize.js), which checks the role embedded
// in the verified access token. This component only prevents a
// non-admin's browser from rendering admin UI it could never successfully
// call the API from anyway; it must never be relied on as the sole check.
export default function RequireRole({ roles }: RequireRoleProps) {
  const user = useAuthStore((s) => s.user);

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}