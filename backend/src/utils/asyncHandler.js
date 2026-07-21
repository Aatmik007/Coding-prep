// Express does not automatically catch rejected promises from async route
// handlers - an unhandled rejection would crash the process or hang the
// request. Wrapping every controller in asyncHandler forwards any thrown
// error to `next(err)`, where errorHandler.js middleware takes over.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;