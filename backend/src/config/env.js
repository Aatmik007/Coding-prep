const dotenv = require('dotenv');
dotenv.config();

// Fail fast: if a required secret is missing, crash on boot instead of
// failing later at request-time in a confusing way.
const required = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'DATABASE_URL',
  'ENCRYPTION_KEY',
];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '30d',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackUrl: process.env.GOOGLE_CALLBACK_URL,
  },

  github: {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackUrl: process.env.GITHUB_CALLBACK_URL,
    // Separate callback URL for the "Connect GitHub for analytics" flow
    // (Phase 3), distinct from the login-flow callback above - see
    // services/github/oauthState.service.js for why these are kept apart.
    connectCallbackUrl:
      process.env.GITHUB_CONNECT_CALLBACK_URL ||
      'http://localhost:5000/api/v1/github/connect/callback',
    connectScopes: process.env.GITHUB_CONNECT_SCOPES || 'read:user,repo',
  },

  cookieDomain: process.env.COOKIE_DOMAIN || 'localhost',

  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'AI Coding Analytics <no-reply@example.com>',
  },

  // 32-byte (64 hex character) key used to AES-256-GCM encrypt GitHub
  // access tokens before they're stored (see utils/encryption.js and
  // GitHubAccount.accessTokenEncrypted in the Prisma schema).
  encryptionKey: process.env.ENCRYPTION_KEY,
};