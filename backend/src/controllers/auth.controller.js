const authService = require('../services/auth.service');
const tokenService = require('../services/token.service');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { refreshTokenCookieOptions } = require('../utils/cookieOptions');
const env = require('../config/env');

// A controller's only jobs are: (1) pull data out of the request,
// (2) call a service to do the actual work, (3) shape the HTTP response.
// No business logic and no direct database access belongs here - that
// keeps controllers thin and easy to test/replace (e.g. swapping REST for
// GraphQL later would only mean rewriting this layer).

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(user.id);

  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);
  res
    .status(201)
    .json(new ApiResponse(201, 'Account created', { user, accessToken }));
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.body);
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(user.id);

  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);
  res.status(200).json(new ApiResponse(200, 'Logged in', { user, accessToken }));
});

// POST /api/v1/auth/refresh
// Reads the refresh token from the httpOnly cookie (never from the body -
// client-side JS cannot read this cookie, so it also cannot be tricked
// into sending someone else's token). Issues a fresh token pair and
// rotates the cookie. This is the endpoint the frontend's axios
// interceptor calls automatically whenever an access token expires.
const refresh = asyncHandler(async (req, res) => {
  const oldToken = req.cookies?.refreshToken;
  if (!oldToken) throw new ApiError(401, 'No refresh token provided');

  const { accessToken, refreshToken } = await tokenService.rotateRefreshToken(oldToken);

  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);
  res.status(200).json(new ApiResponse(200, 'Token refreshed', { accessToken }));
});

// POST /api/v1/auth/logout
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
  res.status(200).json(new ApiResponse(200, 'Logged out'));
});

// GET /api/v1/auth/me  (protected by `authenticate` middleware)
const getMe = asyncHandler(async (req, res) => {
  const userModel = require('../models/user.model');
  const user = await userModel.findById(req.userId);
  if (!user) throw new ApiError(404, 'User not found');
  res.status(200).json(new ApiResponse(200, 'Current user', authService.sanitizeUser(user)));
});

// Shared by both OAuth callbacks (Google + GitHub). Passport has already
// resolved `req.user` to our own User row by this point (see
// config/passport.js). We issue our own JWT pair exactly as we would for
// password login, then redirect back to the frontend with the access
// token as a one-time URL fragment - the frontend reads it once on load
// and stores it in memory, never in localStorage.
const oauthCallback = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken } = await tokenService.issueTokenPair(req.user.id);
  res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);
  res.redirect(`${env.clientUrl}/oauth/callback#accessToken=${accessToken}`);
});

module.exports = { register, login, refresh, logout, getMe, oauthCallback };