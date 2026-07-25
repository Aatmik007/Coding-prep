const prisma = require('../config/db');

function create({ tokenHash, userId, expiresAt }) {
  return prisma.emailVerificationToken.create({ data: { tokenHash, userId, expiresAt } });
}

function findByHash(tokenHash) {
  return prisma.emailVerificationToken.findUnique({ where: { tokenHash } });
}

function markConsumed(id) {
  return prisma.emailVerificationToken.update({ where: { id }, data: { consumed: true } });
}

// Used before sending a fresh verification email so a user who requests
// several links in a row doesn't accumulate a pile of valid tokens.
function invalidateAllForUser(userId) {
  return prisma.emailVerificationToken.updateMany({
    where: { userId, consumed: false },
    data: { consumed: true },
  });
}

module.exports = { create, findByHash, markConsumed, invalidateAllForUser };