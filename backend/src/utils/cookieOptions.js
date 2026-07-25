const env = require('../config/env');

// The refresh token is stored in an httpOnly cookie rather than
// localStorage. httpOnly means client-side JavaScript cannot read it at
// all, which closes off the most common way an XSS bug turns into full
// account takeover. `secure` restricts the cookie to HTTPS in production,
// and `sameSite: 'lax'` blocks it from being sent on most cross-site
// requests, which mitigates CSRF.
const refreshTokenCookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax',
  domain: env.cookieDomain,
  path: '/api/v1/auth', // only sent to auth endpoints, never leaked to other routes
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days, matches JWT_REFRESH_EXPIRY
};

// The CSRF cookie is deliberately NOT httpOnly - the frontend's JS needs
// to read its value and echo it back as an X-CSRF-Token header (the
// "double-submit cookie" pattern). See middlewares/csrf.js for why this
// is safe: a cross-site attacker can trigger a request that carries the
// cookie automatically, but cannot read the cookie's value from another
// origin to put it in a header, so they can't produce a matching pair.
const csrfCookieOptions = {
  httpOnly: false,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax',
  domain: env.cookieDomain,
  path: '/api/v1/auth',
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

module.exports = { refreshTokenCookieOptions, csrfCookieOptions };