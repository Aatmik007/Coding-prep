const prisma = require('../config/db');

// This file is the only place that talks to Prisma about `User` rows.
// Services call these functions instead of importing `prisma` directly,
// so if the database or ORM ever changes, only this file needs to change.

function findByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

function findById(id) {
  return prisma.user.findUnique({ where: { id } });
}

function findByLinkedAccount(provider, providerUserId) {
  return prisma.user.findFirst({
    where: {
      linkedAccounts: {
        some: { provider, providerUserId },
      },
    },
    include: { linkedAccounts: true },
  });
}

function createWithPassword({ email, passwordHash, name }) {
  return prisma.user.create({
    data: { email, password: passwordHash, name },
  });
}

// Creates a user from an OAuth profile and immediately attaches the
// LinkedAccount row in the same transaction, so we never end up with a
// user that has no way to log in.
function createWithLinkedAccount({ email, name, avatarUrl, provider, providerUserId }) {
  return prisma.user.create({
    data: {
      email,
      name,
      avatarUrl,
      isEmailVerified: true, // the OAuth provider already verified this email
      linkedAccounts: {
        create: { provider, providerUserId },
      },
    },
    include: { linkedAccounts: true },
  });
}

function attachLinkedAccount(userId, provider, providerUserId) {
  return prisma.linkedAccount.create({
    data: { userId, provider, providerUserId },
  });
}

function markEmailVerified(userId) {
  return prisma.user.update({ where: { id: userId }, data: { isEmailVerified: true } });
}

function updatePassword(userId, passwordHash) {
  return prisma.user.update({ where: { id: userId }, data: { password: passwordHash } });
}

module.exports = {
  findByEmail,
  findById,
  findByLinkedAccount,
  createWithPassword,
  createWithLinkedAccount,
  attachLinkedAccount,
  markEmailVerified,
  updatePassword,
};