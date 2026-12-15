import crypto from 'node:crypto';
import env from '../config/env.js';

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function isCloudinaryConfigured(config = env) {
  return Boolean(
    config?.cloudinaryCloudName &&
      config?.cloudinaryApiKey &&
      config?.cloudinaryApiSecret
  );
}

/**
 * Verify both declared MIME type and binary magic bytes so spoofed uploads are rejected.
 */
export function validateImageBuffer(buffer, contentType) {
  const mime = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(mime)) {
    return {
      valid: false,
      reason: 'Unsupported image format. Allowed formats: JPEG, PNG, WebP.',
    };
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, reason: 'Image file is empty.' };
  }

  if (buffer.length > MAX_AVATAR_BYTES) {
    return { valid: false, reason: 'Image size must be 2 MB or smaller.' };
  }

  const isJpeg =
    mime === 'image/jpeg' &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    mime === 'image/png' &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;

  const isWebp =
    mime === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    return {
      valid: false,
      reason: 'File content does not match the declared image format.',
    };
  }

  return { valid: true, mime };
}

export function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${sorted}${apiSecret}`)
    .digest('hex');
}

export async function uploadAvatarToCloudinary(
  buffer,
  { contentType, userId },
  { config = env, fetchFn = globalThis.fetch } = {}
) {
  if (!isCloudinaryConfigured(config)) {
    const err = new Error('Cloud image storage is not configured.');
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = config.cloudinaryFolder || 'marketpulse/avatars';
  const publicId = `avatar_${String(userId)}_${timestamp}`;

  const signature = signCloudinaryParams(
    { folder, public_id: publicId, timestamp },
    config.cloudinaryApiSecret
  );

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: contentType }), `${publicId}.bin`);
  form.append('api_key', config.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudinaryCloudName)}/image/upload`;
  const response = await fetchFn(endpoint, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(15_000),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.secure_url) {
    throw new Error(payload?.error?.message || 'Cloudinary upload failed.');
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id || `${folder}/${publicId}`,
  };
}

export async function deleteAvatarFromCloudinary(
  publicId,
  { config = env, fetchFn = globalThis.fetch } = {}
) {
  if (!publicId || !isCloudinaryConfigured(config)) {
    return { skipped: true };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    config.cloudinaryApiSecret
  );

  const body = new URLSearchParams({
    public_id: publicId,
    api_key: config.cloudinaryApiKey,
    timestamp: String(timestamp),
    signature,
  });

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudinaryCloudName)}/image/destroy`;
  const response = await fetchFn(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(10_000),
  });

  const payload = await response.json().catch(() => ({}));
  return { ok: response.ok, result: payload?.result || null };
}
