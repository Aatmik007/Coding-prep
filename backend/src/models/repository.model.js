const prisma = require('../config/db');

function findByGithubAccountId(githubAccountId) {
  return prisma.repository.findMany({
    where: { githubAccountId },
    include: { stats: true },
    orderBy: { stargazersCount: 'desc' },
  });
}

// Ownership-checked lookup: a repository is only ever returned if it
// belongs to the given account, which is how the controller prevents one
// user from viewing another user's repository details by guessing an id
// (an IDOR check enforced at the data layer, not just the controller).
function findByIdForAccount(id, githubAccountId) {
  return prisma.repository.findFirst({
    where: { id, githubAccountId },
    include: { stats: true },
  });
}

// Replaces the entire repository set for an account in one transaction.
// Repos can be renamed, deleted, made private, or newly created on
// GitHub's side between syncs - rather than trying to diff and
// reconcile every field, each sync simply deletes the old snapshot and
// inserts a fresh one. RepositoryStats rows cascade-delete along with
// their parent Repository, so they're recreated by the caller afterward.
async function replaceAllForAccount(githubAccountId, repositories) {
  return prisma.$transaction([
    prisma.repository.deleteMany({ where: { githubAccountId } }),
    ...repositories.map((repo) => prisma.repository.create({ data: repo })),
  ]);
}

module.exports = { findByGithubAccountId, findByIdForAccount, replaceAllForAccount };