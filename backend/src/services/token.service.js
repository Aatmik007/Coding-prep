const crypto = require('crypto');
const jwtUtil = require('../utils/jwt');
const tokenModel = require('../models/token.model');
const userModel = require('../models/user.model');
const ApiError = require('../utils/ApiError');

// Why refresh tokens exist at all:
// Access tokens are short-lived (15 min) on purpose, so a stolen access
// token is only useful for a short window. But if the user had to log in
// again every 15 minutes, the app would be unusable. The refresh token is
// a long-lived credential (30 days) whose *only* job is to obtain new
// access tokens, and it is never sent on normal API requests - only to the
// dedicated /refresh endpoint - which shrinks its exposure surface.

// We never store the raw refresh token in the database. If the database
// were ever leaked, raw tokens would let an attacker impersonate every
// user forever. Storing only a SHA-256 hash means a database leak alone
// is not enough to forge a session - the attacker would still need the
// original token, which only ever lived in the user's browser cookie.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueTokenPair(userId, role) {
  const accessToken = jwtUtil.signAccessToken(userId, role);

  const tokenId = crypto.randomUUID();
  const refreshToken = jwtUtil.signRefreshToken(userId, tokenId);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await tokenModel.create({
    tokenHash: hashToken(refreshToken),
    userId,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

// Rotation: every time a refresh token is used, it is revoked and a brand
// new one is issued. If a stolen refresh token is ever replayed by an
// attacker *after* the legitimate user has already rotated it, the old
// token's hash will no longer match an active row, and reuse is detected.
async function rotateRefreshToken(oldRefreshToken) {
  let payload;
  try {
    payload = jwtUtil.verifyRefreshToken(oldRefreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const existing = await tokenModel.findByHash(hashToken(oldRefreshToken));

  if (!existing || existing.revoked || existing.expiresAt < new Date()) {
    // Reused or unknown token: revoke every session for this user as a
    // precaution, since this strongly suggests token theft.
    if (existing) await tokenModel.revokeAllForUser(existing.userId);
    throw new ApiError(401, 'Refresh token has already been used or revoked');
  }

  await tokenModel.revokeById(existing.id);
  const user = await userModel.findById(payload.sub);
  if (!user) throw new ApiError(401, 'User no longer exists');
  return issueTokenPair(user.id, user.role);
}

async function revokeAllSessions(userId) {
  await tokenModel.revokeAllForUser(userId);
}

module.exports = { issueTokenPair, rotateRefreshToken, revokeAllSessions, hashToken };