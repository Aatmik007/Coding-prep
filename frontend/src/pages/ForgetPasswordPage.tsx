import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import Field from '../components/Field';
import { useForgotPassword } from '../hooks/useAuthQueries';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const forgotPassword = useForgotPassword();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    forgotPassword.mutate({ email });
  }

  // The backend deliberately returns the same success message whether or
  // not the email is registered (see backend/src/services/auth.service.js
  // forgotPassword()), so this page can safely show one message either
  // way without leaking which emails have accounts.
  if (forgotPassword.isSuccess) {
    return (
      <AuthLayout title="Check your email" subtitle="">
        <p className="text-sm text-slate-400">
          If an account with that email exists, we've sent a password reset link to{' '}
          <span className="text-slate-200">{email}</span>. It expires in 30 minutes.
        </p>
        <Link
          to="/login"
          className="mt-6 block text-center text-sm font-medium text-signal-500 hover:text-signal-400"
        >
          Back to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="We'll email you a link to reset it.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />

        {forgotPassword.isError && (
          <p className="text-sm text-diffRemove" role="alert">
            Something went wrong. Please try again.
          </p>
        )}

        <button
          type="submit"
          disabled={forgotPassword.isPending}
          className="mt-2 rounded-md bg-signal-500 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-signal-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {forgotPassword.isPending ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered it?{' '}
        <Link to="/login" className="font-medium text-signal-500 hover:text-signal-400">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}