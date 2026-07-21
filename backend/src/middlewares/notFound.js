const ApiError = require('../utils/ApiError');

// Mounted after all real routes but before errorHandler. If a request
// reaches this point, no route matched, so we turn it into a proper
// ApiError instead of Express's default HTML 404 page.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;