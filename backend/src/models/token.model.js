const prisma = require('../config/db');

function create({ tokenHash, userId, expiresAt }) {
  return prisma.refreshToken.create({ data: { tokenHash, userId, expiresAt } });
}

function findByHash(tokenHash) {
  return prisma.refreshToken.findUnique({ where: { tokenHash } });
}

function revokeById(id) {
  return prisma.refreshToken.update({ where: { id }, data: { revoked: true } });
}

// Used for "log out of all devices" - revokes every refresh token
// belonging to a user in one query.
function revokeAllForUser(userId) {
  return prisma.refreshToken.updateMany({
    where: { userId, revoked: false },
    data: { revoked: true },
  });
}

module.exports = { create, findByHash, revokeById, revokeAllForUser };