const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');
const emailService = require('./email.service');
const ApiError = require('../utils/ApiError');

const SALT_ROUNDS = 12; // higher = slower to brute-force but slower to hash; 12 is a common secure default

async function register({ email, password, name }) {
  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Passwords are never stored in plain text. bcrypt salts and hashes the
  // password so that (a) two users with the same password get different
  // hashes, and (b) even a stolen database does not directly reveal
  // passwords - it would require expensive brute-force per hash.
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userModel.createWithPassword({ email, passwordHash, name });

  // Fire-and-forget in the sense that a slow/failed email provider should
  // never block registration from succeeding - the user can always
  // request the verification email again from the dashboard.
  emailService.sendVerificationEmail(user).catch((err) => {
    console.error('Failed to send verification email:', err.message);
  });

  return sanitizeUser(user);
}

async function login({ email, password }) {
  const user = await userModel.findByEmail(email);

  // Deliberately vague error message: "no such user" vs "wrong password"
  // are collapsed into one message so an attacker cannot use the login
  // endpoint to enumerate which emails have accounts.
  if (!user || !user.password) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return sanitizeUser(user);
}

// Called from the Passport OAuth strategy callbacks (see config/passport.js).
// Finds an existing user linked to this provider account, or creates one.
async function findOrCreateOAuthUser({ provider, providerUserId, email, name, avatarUrl }) {
  const existing = await userModel.findByLinkedAccount(provider, providerUserId);
  if (existing) return sanitizeUser(existing);

  // If a user already registered with this email via password (or another
  // provider), link this provider to that existing account instead of
  // creating a duplicate user. This is the "prevent duplicate accounts"
  // rule: one email should only ever map to one User row, no matter how
  // many login methods it uses.
  const byEmail = email ? await userModel.findByEmail(email) : null;
  if (byEmail) {
    await userModel.attachLinkedAccount(byEmail.id, provider, providerUserId);
    return sanitizeUser(byEmail);
  }

  const created = await userModel.createWithLinkedAccount({
    email,
    name,
    avatarUrl,
    provider,
    providerUserId,
  });
  return sanitizeUser(created);
}

// Resends a verification email for a logged-in-but-unverified user. Takes
// a userId (from the authenticate middleware) rather than an email, so a
// caller can't ask this endpoint to send a verification email to an
// address that isn't theirs.
async function resendVerificationEmail(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.isEmailVerified) throw new ApiError(400, 'Email is already verified');

  await emailService.sendVerificationEmail(user);
}

async function verifyEmail(token) {
  const userId = await emailService.consumeVerificationToken(token);
  if (!userId) {
    throw new ApiError(400, 'Verification link is invalid or has expired');
  }

  await userModel.markEmailVerified(userId);
}

// Deliberately does NOT throw or reveal whether the email exists - the
// response is identical either way. Revealing "no account with that
// email" here would let an attacker enumerate registered addresses via
// the forgot-password form, exactly the same concern as in login().
async function forgotPassword(email) {
  const user = await userModel.findByEmail(email);
  if (!user || !user.password) {
    // No account, or an OAuth-only account with no password to reset:
    // silently succeed from the caller's perspective.
    return;
  }
  await emailService.sendPasswordResetEmail(user);
}

async function resetPassword(token, newPassword) {
  const userId = await emailService.consumeResetToken(token);
  if (!userId) {
    throw new ApiError(400, 'Reset link is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await userModel.updatePassword(userId, passwordHash);

  // Resetting the password is a strong signal that the account may have
  // been compromised (or the user simply forgot their password and wants
  // a clean slate) - either way, every existing session is revoked so a
  // stolen refresh token from before the reset can no longer be used.
  const tokenService = require('./token.service');
  await tokenService.revokeAllSessions(userId);
}

// Never send the password hash to the client, even accidentally. This is
// the single choke point every auth flow passes through before a user
// object is returned to a controller.
function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

module.exports = {
  register,
  login,
  findOrCreateOAuthUser,
  resendVerificationEmail,
  verifyEmail,
  forgotPassword,
  resetPassword,
  sanitizeUser,
};