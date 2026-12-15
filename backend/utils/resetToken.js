import crypto from 'node:crypto';

export const RESET_TOKEN_BYTES = 32;
export const RESET_TOKEN_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Hash a raw password-reset token with SHA-256 before storing or querying in MongoDB.
 */
export function hashPasswordResetToken(rawToken) {
  return crypto
    .createHash('sha256')
    .update(String(rawToken || ''))
    .digest('hex');
}

/**
 * Generate a cryptographically random password-reset token, its SHA-256 hash,
 * and a short expiration timestamp. Only tokenHash and expiresAt should be persisted.
 */
export function generatePasswordResetToken(ttlMs = RESET_TOKEN_EXPIRY_MS) {
  const rawToken = crypto.randomBytes(RESET_TOKEN_BYTES).toString('hex');
  const tokenHash = hashPasswordResetToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
  return { rawToken, tokenHash, expiresAt };
}
