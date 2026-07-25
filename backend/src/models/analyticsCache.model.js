const prisma = require('../config/db');

function upsert({ key, value, expiresAt }) {
  return prisma.analyticsCache.upsert({
    where: { key },
    create: { key, value, expiresAt },
    update: { value, expiresAt },
  });
}

function findByKey(key) {
  return prisma.analyticsCache.findUnique({ where: { key } });
}

function deleteByKey(key) {
  // deleteMany (not delete) so calling this on a key that doesn't exist
  // never throws - callers can always call it defensively.
  return prisma.analyticsCache.deleteMany({ where: { key } });
}

// Sweeps rows whose expiresAt has already passed. Not required for
// correctness (findByKey always re-checks expiresAt itself), but keeps the
// table from growing unbounded with stale entries. Called periodically by
// the background sync job (see jobs/githubSync.job.js).
function deleteExpired() {
  return prisma.analyticsCache.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

module.exports = { upsert, findByKey, deleteByKey, deleteExpired };