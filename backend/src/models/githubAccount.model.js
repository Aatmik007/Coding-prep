const prisma = require('../config/db');

function findByUserId(userId) {
  return prisma.gitHubAccount.findUnique({ where: { userId } });
}

function findById(id) {
  return prisma.gitHubAccount.findUnique({ where: { id } });
}

// "If already connected, don't create duplicate accounts": this upsert is
// keyed on the @unique userId column, so connecting a second time (e.g.
// after revoking and re-granting access on GitHub's side) updates the
// existing row - including rotating in a new encrypted token - rather
// than ever creating a second GitHubAccount for the same user.
function upsertByUserId(userId, data) {
  return prisma.gitHubAccount.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

function updateProfile(id, profileData) {
  return prisma.gitHubAccount.update({ where: { id }, data: profileData });
}

function updateSyncStatus(id, { syncStatus, lastSyncedAt, lastSyncError }) {
  return prisma.gitHubAccount.update({
    where: { id },
    data: { syncStatus, lastSyncedAt, lastSyncError },
  });
}

function deleteByUserId(userId) {
  // Cascades to Repository, RepositoryStats, LanguageStats, Contribution,
  // and DeveloperScore via onDelete: Cascade in the Prisma schema, so
  // disconnecting cleanly removes every derived row in one call.
  return prisma.gitHubAccount.deleteMany({ where: { userId } });
}

// Used by the background sync job: any account whose last successful sync
// was more than `cutoff` ago (or that has never synced at all) is due for
// a refresh. Excludes accounts currently mid-sync so the hourly job never
// starts a second overlapping sync for the same account.
function findAccountsNeedingSync(cutoff) {
  return prisma.gitHubAccount.findMany({
    where: {
      syncStatus: { not: 'SYNCING' },
      OR: [{ lastSyncedAt: null }, { lastSyncedAt: { lt: cutoff } }],
    },
  });
}

module.exports = {
  findByUserId,
  findById,
  upsertByUserId,
  updateProfile,
  updateSyncStatus,
  deleteByUserId,
  findAccountsNeedingSync,
};