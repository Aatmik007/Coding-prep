const prisma = require('../config/db');

function findByGithubAccountId(githubAccountId) {
  return prisma.languageStats.findMany({
    where: { githubAccountId },
    orderBy: { bytes: 'desc' },
  });
}

// Same "delete and reinsert" strategy as Repository.replaceAllForAccount -
// a language's byte count and percentage only make sense as a full
// snapshot across all repos at once, so partial updates would leave
// percentages that no longer sum to 100.
async function replaceAllForAccount(githubAccountId, languageRows) {
  return prisma.$transaction([
    prisma.languageStats.deleteMany({ where: { githubAccountId } }),
    ...languageRows.map((row) =>
      prisma.languageStats.create({ data: { githubAccountId, ...row } })
    ),
  ]);
}

module.exports = { findByGithubAccountId, replaceAllForAccount };