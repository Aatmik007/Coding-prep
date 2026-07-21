import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import OAuthButtons from '../components/OAuthButtons';
import Field from '../components/Field';
import { useRegister } from '../hooks/useAuthQueries';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const navigate = useNavigate();
  const register = useRegister();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    register.mutate(
      { name, email, password },
      { onSuccess: () => navigate('/dashboard') }
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start tracking your growth today.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Name" type="text" value={name} onChange={setName} autoComplete="name" />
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
          autoComplete="new-password"
          hint="At least 8 characters, one uppercase letter, one number"
        />

        {register.isError && (
          <p className="text-sm text-diffRemove" role="alert">
            {(register.error as any)?.response?.data?.message || 'Something went wrong'}
          </p>
        )}

        <button
          type="submit"
          disabled={register.isPending}
          className="mt-2 rounded-md bg-signal-500 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-signal-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {register.isPending ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-slate-600">
        <span className="h-px flex-1 bg-ink-700" />
        or
        <span className="h-px flex-1 bg-ink-700" />
      </div>

      <OAuthButtons />

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-signal-500 hover:text-signal-400">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}