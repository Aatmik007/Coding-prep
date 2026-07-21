import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-6 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 block font-mono text-lg font-semibold text-slate-100">
          git<span className="text-signal-500">gud</span>
        </Link>

        <div className="rounded-lg border border-ink-700 bg-ink-900 p-8 shadow-xl shadow-black/30">
          <h1 className="font-mono text-xl font-semibold text-slate-50">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}