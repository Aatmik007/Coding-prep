const crypto = require('crypto');
const authService = require('../services/auth.service');
const tokenService = require('../services/token.service');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { refreshTokenCookieOptions, csrfCookieOptions } = require('../utils/cookieOptions');
const env = require('../config/env');

// A controller's only jobs are: (1) pull data out of the request,
// (2) call a service to do the actual work, (3) shape the HTTP response.
// No business logic and no direct database access belongs here - that
// keeps controllers thin and easy to test/replace (e.g. swapping REST for
// GraphQL later would only mean rewriting this layer).

// Sets both the httpOnly refreshToken cookie and the JS-readable
// csrfToken cookie together, since every flow that issues a refresh token
// also needs to hand the frontend a fresh CSRF token to pair with it (see
// middlewares/csrf.js for why the two travel together).
function setAuthCookies(res, refreshToken) {
  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);
  const csrfToken = crypto.randomBytes(32).toString('hex');
  res.cookie('csrfToken', csrfToken, csrfCookieOptions);
}

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(user.id, user.role);

  setAuthCookies(res, refreshToken);
  res
    .status(201)
    .json(new ApiResponse(201, 'Account created. Check your email to verify your address.', { user, accessToken }));
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.body);
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(user.id, user.role);

  setAuthCookies(res, refreshToken);
  res.status(200).json(new ApiResponse(200, 'Logged in', { user, accessToken }));
});

// POST /api/v1/auth/refresh
// Reads the refresh token from the httpOnly cookie (never from the body -
// client-side JS cannot read this cookie, so it also cannot be tricked
// into sending someone else's token). Protected by verifyCsrf (see
// routes/auth.routes.js) since this route authenticates purely via an
// ambient cookie. Issues a fresh token pair and rotates both cookies.
const refresh = asyncHandler(async (req, res) => {
  const oldToken = req.cookies?.refreshToken;
  if (!oldToken) throw new ApiError(401, 'No refresh token provided');

  const { accessToken, refreshToken } = await tokenService.rotateRefreshToken(oldToken);

  setAuthCookies(res, refreshToken);
  res.status(200).json(new ApiResponse(200, 'Token refreshed', { accessToken }));
});

// POST /api/v1/auth/logout
// Also protected by verifyCsrf for the same reason as /refresh.
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    // Best-effort revoke: if the token is already invalid/expired we still
    // want to clear the cookie and return success from the client's
    // perspective, so lookup/revoke failures are swallowed here.
    const tokenModel = require('../models/token.model');
    const existing = await tokenModel.findByHash(tokenService.hashToken(token)).catch(() => null);
    if (existing) await tokenModel.revokeById(existing.id).catch(() => null);
  }
  res.clearCookie('refreshToken', { ...refreshTokenCookieOptions, maxAge: undefined });
  res.clearCookie('csrfToken', { ...csrfCookieOptions, maxAge: undefined });
  res.status(200).json(new ApiResponse(200, 'Logged out'));
});

// POST /api/v1/auth/logout-all  (protected by `authenticate`)
// "Logout from all devices": revokes every refresh token for this user,
// not just the one in the current browser's cookie. Since this route
// requires a Bearer access token (not just the cookie), a cross-site
// attacker cannot forge this request, so no CSRF check is needed here.
const logoutAll = asyncHandler(async (req, res) => {
  await tokenService.revokeAllSessions(req.userId);
  res.clearCookie('refreshToken', { ...refreshTokenCookieOptions, maxAge: undefined });
  res.clearCookie('csrfToken', { ...csrfCookieOptions, maxAge: undefined });
  res.status(200).json(new ApiResponse(200, 'Logged out of all devices'));
});

// GET /api/v1/auth/me  (protected by `authenticate` middleware)
const getMe = asyncHandler(async (req, res) => {
  const userModel = require('../models/user.model');
  const user = await userModel.findById(req.userId);
  if (!user) throw new ApiError(404, 'User not found');
  res.status(200).json(new ApiResponse(200, 'Current user', authService.sanitizeUser(user)));
});

// POST /api/v1/auth/email/verify/resend  (protected by `authenticate`)
const resendVerification = asyncHandler(async (req, res) => {
  await authService.resendVerificationEmail(req.userId);
  res.status(200).json(new ApiResponse(200, 'Verification email sent'));
});

// POST /api/v1/auth/email/verify  (public - the link is the credential)
const verifyEmail = asyncHandler(async (req, res) => {
  await authService.verifyEmail(req.body.token);
  res.status(200).json(new ApiResponse(200, 'Email verified'));
});

// POST /api/v1/auth/forgot-password  (public, rate-limited)
const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  // Same response whether or not the email exists - see auth.service.js
  // forgotPassword() for the enumeration-prevention reasoning.
  res
    .status(200)
    .json(new ApiResponse(200, 'If an account with that email exists, a reset link has been sent'));
});

// POST /api/v1/auth/reset-password  (public, rate-limited - the token is the credential)
const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.status(200).json(new ApiResponse(200, 'Password has been reset. Please log in again.'));
});

// Shared by both OAuth callbacks (Google + GitHub). Passport has already
// resolved `req.user` to our own User row by this point (see
// config/passport.js). We issue our own JWT pair exactly as we would for
// password login, then redirect back to the frontend with the access
// token as a one-time URL fragment - the frontend reads it once on load
// and stores it in memory, never in localStorage.
const oauthCallback = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(req.user.id, req.user.role);
  setAuthCookies(res, refreshToken);
  res.redirect(`${env.clientUrl}/oauth/callback#accessToken=${accessToken}`);
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
  resendVerification,
  verifyEmail,
  forgotPassword,
  resetPassword,
  oauthCallback,
};