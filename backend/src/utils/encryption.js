const crypto = require('crypto');
const env = require('../config/env');

// AES-256-GCM is an authenticated encryption mode: it doesn't just hide
// the plaintext, it also detects tampering. If even one byte of the
// stored ciphertext or auth tag is altered (e.g. a corrupted row, or an
// attacker trying to splice in a different token), decrypt() throws
// instead of silently returning garbage - this matters here because a
// silently-wrong "decrypted" token would otherwise be sent straight to
// GitHub's API as if it were valid.
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits is the recommended IV length for GCM

function getKey() {
  const key = Buffer.from(env.encryptionKey, 'hex');
  if (key.length !== 32) {
    // Fail loudly at the point of use rather than silently encrypting
    // with a wrong-length (and therefore wrong-strength) key.
    throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes)');
  }
  return key;
}

// Returns a single string: "<ivHex>:<authTagHex>:<ciphertextHex>". Storing
// all three components together (rather than three separate database
// columns) keeps GitHubAccount.accessTokenEncrypted a single opaque
// column - callers never need to know or care about the internal format.
function encrypt(plainText) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);

  const ciphertext = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`;
}

function decrypt(payload) {
  const [ivHex, authTagHex, ciphertextHex] = payload.split(':');
  if (!ivHex || !authTagHex || !ciphertextHex) {
    throw new Error('Malformed encrypted payload');
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

  const plainText = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(), // throws if the auth tag doesn't match - i.e. tampering detected
  ]);

  return plainText.toString('utf8');
}

module.exports = { encrypt, decrypt };