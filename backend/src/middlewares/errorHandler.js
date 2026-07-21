const env = require('../config/env');

// Express recognizes this as an error-handling middleware specifically
// because it declares 4 parameters (err, req, res, next). It must be
// registered LAST in app.js, after all routes, so any `next(err)` call
// from anywhere in the app ends up here.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Something went wrong';

  if (!err.isOperational) {
    // Unexpected (programmer) errors are logged with full detail server-side...
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Stack traces only ever go out in development - leaking them in
    // production would hand attackers a map of your file structure.
    ...(env.nodeEnv === 'development' && { stack: err.stack }),
  });
}

module.exports = errorHandler;