const ApiError = require('../utils/ApiError');

// Usage: router.get('/admin/users', authenticate, authorize('ADMIN'), handler)
// Must run AFTER `authenticate`, since it relies on `req.userRole` having
// already been set from the verified JWT payload. Takes one or more
// allowed roles so a route can be opened to e.g. authorize('ADMIN', 'USER')
// if needed, though most protected-by-role routes will only ever list one.
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.userRole) {
      return next(new ApiError(401, 'Authentication required'));
    }

    if (!allowedRoles.includes(req.userRole)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }

    next();
  };
}

module.exports = authorize;