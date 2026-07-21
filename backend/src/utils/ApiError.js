// A normal `throw new Error('message')` has no HTTP status attached.
// ApiError extends Error with a `statusCode`, so controllers can throw
// domain errors (e.g. "wrong password" -> 401) and the central error
// handler middleware knows exactly what status to send back.
class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true; // distinguishes "expected" errors from bugs
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;