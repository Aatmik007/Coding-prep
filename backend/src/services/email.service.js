const crypto = require('crypto');
const mailer = require('../utils/mailer');
const env = require('../config/env');
const emailVerificationModel = require('../models/emailVerification.model');
const passwordResetModel = require('../models/passwordReset.model');

const VERIFY_TOKEN_TTL_HOURS = 24;
const RESET_TOKEN_TTL_MINUTES = 30; // deliberately short - password reset links are high value if intercepted

// Same reasoning as refresh tokens (see token.service.js): we generate a
// random raw token, send that to the user, and store only its SHA-256
// hash. A database leak alone then can't be used to verify emails or
// reset passwords for arbitrary accounts.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function generateRawToken() {
  return crypto.randomBytes(32).toString('hex');
}

async function sendVerificationEmail(user) {
  // Invalidate any previously issued, still-valid verification links
  // first, so only the most recently sent email can ever be used.
  await emailVerificationModel.invalidateAllForUser(user.id);

  const rawToken = generateRawToken();
  const expiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_HOURS * 60 * 60 * 1000);

  await emailVerificationModel.create({
    tokenHash: hashToken(rawToken),
    userId: user.id,
    expiresAt,
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;

  await mailer.sendMail({
    to: user.email,
    subject: 'Verify your email address',
    html: `
      <p>Hi ${user.name},</p>
      <p>Confirm your email address to finish setting up your account:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in ${VERIFY_TOKEN_TTL_HOURS} hours.</p>
    `,
  });
}

// Returns the userId of the account whose email was just verified, so the
// caller (auth.service.js) can update the User row.
async function consumeVerificationToken(rawToken) {
  const row = await emailVerificationModel.findByHash(hashToken(rawToken));

  if (!row || row.consumed || row.expiresAt < new Date()) {
    return null;
  }

  await emailVerificationModel.markConsumed(row.id);
  return row.userId;
}

async function sendPasswordResetEmail(user) {
  await passwordResetModel.invalidateAllForUser(user.id);

  const rawToken = generateRawToken();
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await passwordResetModel.create({
    tokenHash: hashToken(rawToken),
    userId: user.id,
    expiresAt,
  });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;

  await mailer.sendMail({
    to: user.email,
    subject: 'Reset your password',
    html: `
      <p>Hi ${user.name},</p>
      <p>We received a request to reset your password. This link expires in ${RESET_TOKEN_TTL_MINUTES} minutes:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
  });
}

// Returns the userId whose password should be reset, or null if the token
// is invalid/expired/already used.
async function consumeResetToken(rawToken) {
  const row = await passwordResetModel.findByHash(hashToken(rawToken));

  if (!row || row.consumed || row.expiresAt < new Date()) {
    return null;
  }

  await passwordResetModel.markConsumed(row.id);
  return row.userId;
}

module.exports = {
  sendVerificationEmail,
  consumeVerificationToken,
  sendPasswordResetEmail,
  consumeResetToken,
};