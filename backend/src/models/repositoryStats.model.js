const prisma = require('../config/db');

function upsertForRepository(repositoryId, stats) {
  return prisma.repositoryStats.upsert({
    where: { repositoryId },
    create: { repositoryId, ...stats },
    update: stats,
  });
}

module.exports = { upsertForRepository };