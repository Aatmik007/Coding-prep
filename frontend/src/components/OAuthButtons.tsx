// These are plain <a> tags, not React Router <Link>s or fetch calls.
// OAuth login has to be a real full-page navigation: the browser needs to
// leave our app entirely, go to Google/GitHub's own login page, and come
// back. A client-side route or XHR request cannot do that.
const API_URL = import.meta.env.VITE_API_URL;

export default function OAuthButtons() {
  return (
    <div className="flex flex-col gap-3">
      
        href={`${API_URL}/auth/google`}
        className="flex items-center justify-center gap-3 rounded-md border border-ink-600 bg-ink-800 py-2.5 text-sm font-medium text-slate-200 transition hover:border-signal-500/50 hover:bg-ink-700"
      >
        <GoogleMark />
        Continue with Google
      </a>
      
        href={`${API_URL}/auth/github`}
        className="flex items-center justify-center gap-3 rounded-md border border-ink-600 bg-ink-800 py-2.5 text-sm font-medium text-slate-200 transition hover:border-signal-500/50 hover:bg-ink-700"
      >
        <GitHubMark />
        Continue with GitHub
      </a>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.35-1.68 3.96-5.5 3.96-3.31 0-6.02-2.74-6.02-6.06s2.7-6.06 6.02-6.06c1.89 0 3.16.8 3.88 1.5l2.65-2.55C16.9 3.16 14.7 2.1 12 2.1 6.98 2.1 2.9 6.14 2.9 11.16S6.98 20.2 12 20.2c6.24 0 8.55-4.38 8.55-8.35 0-.56-.06-.99-.14-1.42z"
      />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.72 0 0 .84-.27 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.79-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.26 10.26 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}