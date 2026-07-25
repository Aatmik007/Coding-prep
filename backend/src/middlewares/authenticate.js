const jwtUtil = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

// Any route that needs `req.user` to exist mounts this middleware first
// (see routes/auth.routes.js `/me` for an example). It expects the access
// token as a Bearer token in the Authorization header - NOT as a cookie -
// because access tokens are meant to be attached per-request by the
// frontend's axios interceptor and kept out of cookies entirely, so they
// are never sent automatically by the browser to every domain.
function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required'));
  }

  const token = header.slice('Bearer '.length);

  try {
    const payload = jwtUtil.verifyAccessToken(token);
    req.userId = payload.sub; // controllers read req.userId, never trust a client-supplied id
    req.userRole = payload.role; // used by the authorize middleware for RBAC checks
    next();
  } catch (err) {
    // Expired vs malformed both simply mean "not authenticated" from the
    // client's point of view; the frontend's axios interceptor treats any
    // 401 here as "try refreshing the token."
    next(new ApiError(401, 'Invalid or expired access token'));
  }
}

module.exports = authenticate;