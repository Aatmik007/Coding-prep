const prisma = require('../config/db');

function create({ tokenHash, userId, expiresAt }) {
  return prisma.passwordResetToken.create({ data: { tokenHash, userId, expiresAt } });
}

function findByHash(tokenHash) {
  return prisma.passwordResetToken.findUnique({ where: { tokenHash } });
}

function markConsumed(id) {
  return prisma.passwordResetToken.update({ where: { id }, data: { consumed: true } });
}

// Invalidate any older, still-valid reset links whenever a new one is
// requested, so only the most recently requested link can ever be used.
function invalidateAllForUser(userId) {
  return prisma.passwordResetToken.updateMany({
    where: { userId, consumed: false },
    data: { consumed: true },
  });
}

module.exports = { create, findByHash, markConsumed, invalidateAllForUser };