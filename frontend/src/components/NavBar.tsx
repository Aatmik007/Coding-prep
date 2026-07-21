import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="flex items-center justify-between px-6 py-5 sm:px-10">
      <Link to="/" className="font-mono text-lg font-semibold tracking-tight text-slate-100">
        git<span className="text-signal-500">gud</span>
        <span className="animate-pulse text-signal-500">_</span>
      </Link>
      <nav className="flex items-center gap-6 text-sm text-slate-400">
        <Link to="/login" className="transition hover:text-slate-100">
          Log in
        </Link>
        <Link
          to="/register"
          className="rounded-md bg-signal-500 px-4 py-2 font-medium text-ink-950 transition hover:bg-signal-400"
        >
          Get started
        </Link>
      </nav>
    </header>
  );
}