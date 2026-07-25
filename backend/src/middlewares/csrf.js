const ApiError = require('../utils/ApiError');

// Why only /refresh and /logout need this:
// Every other mutating endpoint (register, login, forgot-password,
// reset-password) either requires no prior session, or (like /me,
// /logout-all) requires a Bearer access token in the Authorization header
// - and a cross-site attacker's page cannot set a custom header on a
// request it forges, so those are already safe from CSRF. /refresh and
// /logout are the two endpoints that authenticate purely from a cookie
// the browser attaches automatically, which IS something a malicious
// third-party page can trigger - so they need this extra check.
//
// Double-submit cookie pattern: the server set a csrfToken cookie
// (readable by JS, see utils/cookieOptions.js) at the same time as the
// httpOnly refreshToken cookie. The frontend reads that cookie and sends
// its value back as an X-CSRF-Token header on requests to these routes.
// A same-origin script can read its own origin's cookies, so it can do
// this. A cross-site attacker's script cannot read this origin's cookies
// at all (the browser's same-origin policy blocks it), so it cannot
// produce a header that matches the cookie, even though it CAN cause the
// cookie to be sent along automatically.
function verifyCsrf(req, res, next) {
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  next();
}

module.exports = verifyCsrf;