const prisma = require('../config/db');

// Always inserts a new row rather than updating in place - see the
// DeveloperScore model comment in schema.prisma for why this is kept as
// an append-only history.
function create(githubAccountId, scoreData) {
  return prisma.developerScore.create({ data: { githubAccountId, ...scoreData } });
}

function findLatestByAccountId(githubAccountId) {
  return prisma.developerScore.findFirst({
    where: { githubAccountId },
    orderBy: { computedAt: 'desc' },
  });
}

function findHistoryByAccountId(githubAccountId, limit = 30) {
  return prisma.developerScore.findMany({
    where: { githubAccountId },
    orderBy: { computedAt: 'desc' },
    take: limit,
  });
}

module.exports = { create, findLatestByAccountId, findHistoryByAccountId };