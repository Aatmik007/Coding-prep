const rateLimit = require('express-rate-limit');

// Keyed by IP by default. 10 requests per 15 minutes is generous enough
// for a real user who mistypes a password a couple of times, but throttles
// automated credential-stuffing/brute-force and mass account-creation
// attempts against these specific endpoints.
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true, // return RateLimit-* headers
  legacyHeaders: false, // don't bother with the deprecated X-RateLimit-* headers
  message: { success: false, message: 'Too many attempts. Please try again later.' },
});

module.exports = { authRateLimiter };