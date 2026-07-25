import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import OAuthButtons from '../components/OAuthButtons';
import Field from '../components/Field';
import { useLogin } from '../hooks/useAuthQueries';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const navigate = useNavigate();
  const login = useLogin();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate(
      { email, password },
      { onSuccess: () => navigate('/dashboard') }
    );
  }

  return (
    <AuthLayout title="Log in" subtitle="Pick up where your progress left off.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />

        <Link
          to="/forgot-password"
          className="-mt-2 self-end text-xs font-medium text-slate-500 hover:text-signal-500"
        >
          Forgot password?
        </Link>

        {login.isError && (
          <p className="text-sm text-diffRemove" role="alert">
            {(login.error as any)?.response?.data?.message || 'Something went wrong'}
          </p>
        )}

        <button
          type="submit"
          disabled={login.isPending}
          className="mt-2 rounded-md bg-signal-500 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-signal-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {login.isPending ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-slate-600">
        <span className="h-px flex-1 bg-ink-700" />
        or
        <span className="h-px flex-1 bg-ink-700" />
      </div>

      <OAuthButtons />

      <p className="mt-6 text-center text-sm text-slate-500">
        No account yet?{' '}
        <Link to="/register" className="font-medium text-signal-500 hover:text-signal-400">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}