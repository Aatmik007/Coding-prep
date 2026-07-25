import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import Field from '../components/Field';
import { useResetPassword } from '../hooks/useAuthQueries';

export default function ResetPasswordPage() {
  // The reset link the user clicked is
  // `${CLIENT_URL}/reset-password?token=<rawToken>` (built by
  // backend/src/services/email.service.js). useSearchParams reads the
  // ?token=... query string, distinct from the OAuth callback's URL
  // *fragment* - this one is a normal link a user clicks from their inbox,
  // so there's no concern about it appearing in a Referer header here.
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const resetPassword = useResetPassword();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    resetPassword.mutate(
      { token, password },
      { onSuccess: () => navigate('/login', { replace: true }) }
    );
  }

  if (!token) {
    return (
      <AuthLayout title="Invalid link" subtitle="">
        <p className="text-sm text-slate-400">
          This password reset link is missing its token. Please request a new one.
        </p>
        <Link
          to="/forgot-password"
          className="mt-6 block text-center text-sm font-medium text-signal-500 hover:text-signal-400"
        >
          Request a new link
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set a new password" subtitle="Make it something you haven't used before.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field
          label="New password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint="At least 8 characters, one uppercase letter, one number"
        />

        {resetPassword.isError && (
          <p className="text-sm text-diffRemove" role="alert">
            {(resetPassword.error as any)?.response?.data?.message ||
              'This link is invalid or has expired.'}
          </p>
        )}

        <button
          type="submit"
          disabled={resetPassword.isPending}
          className="mt-2 rounded-md bg-signal-500 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-signal-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {resetPassword.isPending ? 'Resetting…' : 'Reset password'}
        </button>
      </form>
    </AuthLayout>
  );
}