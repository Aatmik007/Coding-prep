import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { useVerifyEmail } from '../hooks/useAuthQueries';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const verifyEmail = useVerifyEmail();
  const [attempted, setAttempted] = useState(false);

  // Runs once on mount rather than waiting for a button click - clicking
  // the emailed link should be the only action required to verify.
  useEffect(() => {
    if (token && !attempted) {
      setAttempted(true);
      verifyEmail.mutate({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!token) {
    return (
      <AuthLayout title="Invalid link" subtitle="">
        <p className="text-sm text-slate-400">
          This verification link is missing its token.
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Verifying your email" subtitle="">
      {verifyEmail.isPending && <p className="text-sm text-slate-500">One moment…</p>}

      {verifyEmail.isSuccess && (
        <div>
          <p className="text-sm text-diffAdd">Your email has been verified.</p>
          <Link
            to="/login"
            className="mt-6 block text-center text-sm font-medium text-signal-500 hover:text-signal-400"
          >
            Continue to log in
          </Link>
        </div>
      )}

      {verifyEmail.isError && (
        <div>
          <p className="text-sm text-diffRemove" role="alert">
            {(verifyEmail.error as any)?.response?.data?.message ||
              'This link is invalid or has expired.'}
          </p>
          <Link
            to="/login"
            className="mt-6 block text-center text-sm font-medium text-signal-500 hover:text-signal-400"
          >
            Back to log in
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}