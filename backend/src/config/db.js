const { PrismaClient } = require('@prisma/client');
const env = require('./env');

// A single shared instance is reused everywhere. Creating a new PrismaClient
// per request would open a new connection pool each time and exhaust
// Postgres's max_connections under load.
const prisma = new PrismaClient({
  log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
});

module.exports = prisma;