export default function DashboardPage() {
  return (
    <div>
      <h1 className="font-mono text-2xl font-semibold text-slate-50">Overview</h1>
      <p className="mt-2 text-sm text-slate-500">
        Your GitHub, LeetCode, and Codeforces analytics will appear here starting Phase 4.
      </p>

      <div className="mt-8 grid grid-cols-3 gap-4">
        {['GitHub', 'LeetCode', 'Codeforces'].map((source) => (
          <div
            key={source}
            className="rounded-lg border border-ink-700 bg-ink-900 p-6 font-mono text-sm text-slate-600"
          >
            <p className="text-xs uppercase tracking-wide text-slate-600">{source}</p>
            <p className="mt-3 text-slate-700">not connected yet</p>
          </div>
        ))}
      </div>
    </div>
  );
}