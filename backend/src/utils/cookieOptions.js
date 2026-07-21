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

module.exports = { refreshTokenCookieOptions };