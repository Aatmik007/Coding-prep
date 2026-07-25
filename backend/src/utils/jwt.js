const jwt = require('jsonwebtoken');
const env = require('../config/env');

// Access tokens are short-lived and signed with their own secret.
// Payload carries `sub` (user id) and `role` - role is included so the
// `authorize` middleware can make RBAC decisions straight from the
// verified token without an extra database round-trip on every request.
// Never put anything more sensitive than this in a JWT payload, since it
// is base64-encoded, not encrypted, and anyone holding the token can read it.
function signAccessToken(userId, role) {
  return jwt.sign({ sub: userId, role }, env.jwt.accessSecret, {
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