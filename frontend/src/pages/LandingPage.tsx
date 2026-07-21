import Navbar from '../components/Navbar';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ink-950">
      <Navbar />

      <main className="mx-auto grid max-w-6xl gap-16 px-6 pb-24 pt-12 sm:px-10 lg:grid-cols-2 lg:items-center lg:pt-20">
        <section>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-signal-500">
            github · leetcode · codeforces
          </p>
          <h1 className="font-mono text-4xl font-semibold leading-[1.1] tracking-tight text-slate-50 sm:text-5xl">
            Your coding progress,
            <br />
            read like a diff.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-slate-400">
            One dashboard that pulls your commits, contest ratings, and problem
            history together, then tells you exactly what changed since last
            week — and what to work on next.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <Link
              to="/register"
              className="rounded-md bg-signal-500 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-signal-400"
            >
              Start tracking — it's free
            </Link>
            <Link
              to="/login"
              className="text-sm font-medium text-slate-400 transition hover:text-slate-100"
            >
              I already have an account →
            </Link>
          </div>
        </section>

        {/* Signature element: a terminal window styled as a git diff of a
            user's stats week-over-week. This is the one bold visual choice
            on the page; everything else stays quiet around it. */}
        <section aria-hidden="true">
          <div className="overflow-hidden rounded-lg border border-ink-700 bg-ink-900 font-mono text-sm shadow-2xl shadow-black/40">
            <div className="flex items-center gap-2 border-b border-ink-700 bg-ink-800 px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-diffRemove/70" />
              <span className="h-3 w-3 rounded-full bg-signal-500/70" />
              <span className="h-3 w-3 rounded-full bg-diffAdd/70" />
              <span className="ml-3 text-xs text-slate-500">weekly_report.diff</span>
            </div>
            <pre className="overflow-x-auto px-5 py-5 leading-7 text-slate-400">
              <span className="text-slate-600">  streak: 12 days</span>
              {'\n'}
              <span className="text-diffRemove">- codeforces_rating: 1340</span>
              {'\n'}
              <span className="text-diffAdd">+ codeforces_rating: 1412</span>
              {'\n'}
              <span className="text-diffRemove">- weak_topics: [dp, graphs, greedy]</span>
              {'\n'}
              <span className="text-diffAdd">+ weak_topics: [graphs]</span>
              {'\n'}
              <span className="text-diffAdd">+ github_commits_this_week: 27</span>
              {'\n'}
              <span className="text-diffAdd">+ interview_readiness: 68% → 79%</span>
            </pre>
          </div>
        </section>
      </main>
    </div>
  );
}