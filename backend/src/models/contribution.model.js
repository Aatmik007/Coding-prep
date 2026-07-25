const prisma = require('../config/db');

function findByGithubAccountId(githubAccountId) {
  return prisma.contribution.findMany({
    where: { githubAccountId },
    orderBy: { date: 'asc' },
  });
}

// Upserts one row per day. Looping upserts (rather than a single bulk
// statement) is deliberate here: GitHub's calendar always returns exactly
// ~365 rows, a small and bounded number, so the simplicity of one upsert
// per day comfortably outweighs the complexity of hand-writing a bulk
// UPSERT ... ON CONFLICT for Prisma. Wrapped in a single transaction so a
// failure partway through never leaves half a year's data written and
// half missing.
async function upsertMany(githubAccountId, contributions) {
  const operations = contributions.map((c) =>
    prisma.contribution.upsert({
      where: { githubAccountId_date: { githubAccountId, date: new Date(c.date) } },
      create: { githubAccountId, date: new Date(c.date), count: c.count },
      update: { count: c.count },
    })
  );
  return prisma.$transaction(operations);
}

module.exports = { findByGithubAccountId, upsertMany };