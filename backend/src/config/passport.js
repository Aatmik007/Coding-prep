const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const env = require('./env');
const authService = require('../services/auth.service');

// --- OAuth architecture, in words ---
// 1. Browser hits GET /api/v1/auth/google -> Passport redirects the browser
//    to Google's consent screen.
// 2. User approves -> Google redirects the browser back to our
//    GOOGLE_CALLBACK_URL with a one-time authorization `code` in the query
//    string.
// 3. Passport's strategy exchanges that code for an access token directly
//    with Google's server (server-to-server, the browser never sees this
//    exchange), then uses the access token to fetch the user's profile.
// 4. The `verify` callback below runs with that profile. Its only job is
//    to map "a Google/GitHub identity" to "a row in our own users table" -
//    it never issues our JWTs itself (that happens in the route handler,
//    see routes/auth.routes.js), keeping this file focused on identity
//    resolution only.
//
// We use passport's "session: false" mode (configured in app.js) because
// this API is stateless and uses JWTs, not server-side sessions - Passport
// is used here purely for its well-tested OAuth handshake implementation.

if (env.google.clientId) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.google.clientId,
        clientSecret: env.google.clientSecret,
        callbackURL: env.google.callbackUrl,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const user = await authService.findOrCreateOAuthUser({
            provider: 'GOOGLE',
            providerUserId: profile.id,
            email: profile.emails?.[0]?.value,
            name: profile.displayName,
            avatarUrl: profile.photos?.[0]?.value,
          });
          done(null, user);
        } catch (err) {
          done(err);
        }
      }
    )
  );
}

if (env.github.clientId) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: env.github.clientId,
        clientSecret: env.github.clientSecret,
        callbackURL: env.github.callbackUrl,
        scope: ['user:email'], // login-only scope for Phase 1; broader repo-read scopes are requested separately in the GitHub analytics phase
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const user = await authService.findOrCreateOAuthUser({
            provider: 'GITHUB',
            providerUserId: String(profile.id),
            email: profile.emails?.[0]?.value,
            name: profile.displayName || profile.username,
            avatarUrl: profile.photos?.[0]?.value,
          });
          done(null, user);
        } catch (err) {
          done(err);
        }
      }
    )
  );
}

module.exports = passport;