const jwt = require('jsonwebtoken');
const env = require('../config/env');

// Access tokens are short-lived and signed with their own secret.
// Payload is intentionally minimal (just `sub`, the user id) - never put
// sensitive data in a JWT payload, since it is base64-encoded, not
// encrypted, and anyone holding the token can read it.
function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiry,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

// Refresh tokens are signed with a DIFFERENT secret than access tokens.
// This matters: if the access-token secret ever leaked, an attacker could
// forge access tokens but still could not forge a refresh token (and vice
// versa), limiting the blast radius of a single leaked secret.
function signRefreshToken(userId, tokenId) {
  return jwt.sign({ sub: userId, jti: tokenId }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiry,
  });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
};