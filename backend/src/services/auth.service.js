const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');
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
  // creating a duplicate user.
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

// Never send the password hash to the client, even accidentally. This is
// the single choke point every auth flow passes through before a user
// object is returned to a controller.
function sanitizeUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

module.exports = { register, login, findOrCreateOAuthUser, sanitizeUser };