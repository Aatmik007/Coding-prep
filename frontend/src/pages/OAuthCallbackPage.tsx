import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { useAuthStore } from '../store/authStore';

// backend/src/controllers/auth.controller.js's oauthCallback redirects here
// with the access token in the URL *fragment* (`#accessToken=...`), not a
// query param. Fragments are never sent to the server by the browser, so
// even though the redirect is `res.redirect()`, the token never touches
// server logs or the Referer header of any request made from this page.
export default function OAuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash.slice(1); // drop leading "#"
    const params = new URLSearchParams(hash);
    const accessToken = params.get('accessToken');

    if (!accessToken) {
      navigate('/login', { replace: true });
      return;
    }

    useAuthStore.getState().setAccessToken(accessToken);

    // Immediately fetch the user profile so the store has `user`, not just
    // the token, before landing on the dashboard.
    api
      .get('/auth/me')
      .then((res) => {
        useAuthStore.getState().setAuth(res.data.data, accessToken);
        navigate('/dashboard', { replace: true });
      })
      .catch(() => navigate('/login', { replace: true }));
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950">
      <p className="font-mono text-sm text-slate-500">Signing you in…</p>
    </div>
  );
}