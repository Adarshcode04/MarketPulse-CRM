import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';

const {
  isCloudinaryConfigured,
  signCloudinaryParams,
  uploadAvatarToCloudinary,
  validateImageBuffer,
  MAX_AVATAR_BYTES,
} = await import('../services/cloudinaryService.js');
const {
  createUploadAvatarHandler,
  createDeleteAvatarHandler,
} = await import('../controllers/authController.js');
const { redactSensitive } = await import('../utils/logger.js');

const VALID_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const VALID_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const VALID_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46,
  0x24, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50,
]);

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function createNextCapture() {
  let error = null;
  const next = (err) => {
    error = err ?? null;
  };
  return {
    next,
    get error() {
      return error;
    },
  };
}

test('validateImageBuffer enforces MIME type, magic bytes, and 2MB size limit', () => {
  assert.equal(validateImageBuffer(VALID_PNG, 'image/png').valid, true);
  assert.equal(validateImageBuffer(VALID_JPEG, 'image/jpeg').valid, true);
  assert.equal(validateImageBuffer(VALID_WEBP, 'image/webp').valid, true);

  // Unsupported MIME
  assert.equal(validateImageBuffer(VALID_PNG, 'image/svg+xml').valid, false);
  assert.equal(validateImageBuffer(VALID_PNG, 'application/pdf').valid, false);

  // Spoofed MIME (plain text labeled as PNG)
  assert.equal(validateImageBuffer(Buffer.from('not-a-png'), 'image/png').valid, false);

  // Empty & oversized
  assert.equal(validateImageBuffer(Buffer.alloc(0), 'image/png').valid, false);
  const oversized = Buffer.alloc(MAX_AVATAR_BYTES + 1);
  VALID_PNG.copy(oversized);
  assert.equal(validateImageBuffer(oversized, 'image/png').valid, false);
});

test('signCloudinaryParams and uploadAvatarToCloudinary build signed requests without leaking secrets', async () => {
  assert.equal(isCloudinaryConfigured({}), false);

  const sig = signCloudinaryParams({ folder: 'marketpulse/avatars', public_id: 'a1', timestamp: 1700000000 }, 'secret');
  assert.equal(sig.length, 40);

  let calledUrl = '';
  const result = await uploadAvatarToCloudinary(
    VALID_PNG,
    { contentType: 'image/png', userId: 'user-1' },
    {
      config: {
        cloudinaryCloudName: 'demo-cloud',
        cloudinaryApiKey: 'key-123',
        cloudinaryApiSecret: 'secret-xyz',
        cloudinaryFolder: 'marketpulse/avatars',
      },
      fetchFn: async (url) => {
        calledUrl = url;
        return {
          ok: true,
          json: async () => ({
            secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/avatar.png',
            public_id: 'marketpulse/avatars/avatar_user-1',
          }),
        };
      },
    }
  );

  assert.match(calledUrl, /demo-cloud\/image\/upload/);
  assert.equal(result.url, 'https://res.cloudinary.com/demo-cloud/image/upload/v1/avatar.png');
});

test('uploadAvatar and deleteAvatar enforce auth scope, replace old image, and handle unconfigured cloud storage', async () => {
  // Unconfigured Cloudinary -> 503
  const unconfigured = createUploadAvatarHandler({
    cloudinaryConfigured: () => false,
  });
  const unconfNext = createNextCapture();
  await unconfigured(
    { user: { _id: '507f1f77bcf86cd799439011' }, body: VALID_PNG, headers: { 'content-type': 'image/png' } },
    createMockRes(),
    unconfNext.next
  );
  assert.equal(unconfNext.error?.statusCode, 503);

  // Invalid file -> 400
  const badNext = createNextCapture();
  await unconfigured(
    { user: { _id: '507f1f77bcf86cd799439011' }, body: Buffer.from('bad'), headers: { 'content-type': 'text/plain' } },
    createMockRes(),
    badNext.next
  );
  assert.equal(badNext.error?.statusCode, 400);

  // Successful upload replaces old image and deletes old publicId
  let deletedPublicId = null;
  let storedUser = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    email: 'test@example.com',
    role: 'Sales Representative',
    status: 'Active',
    avatarUrl: 'https://res.cloudinary.com/demo/old.png',
    avatarPublicId: 'marketpulse/avatars/old_id',
  };

  const UserModel = {
    findById: () => ({
      select: async () => storedUser,
    }),
    findByIdAndUpdate: async (_id, update) => {
      storedUser = { ...storedUser, ...update.$set };
      return storedUser;
    },
  };

  const uploadHandler = createUploadAvatarHandler({
    UserModel,
    cloudinaryConfigured: () => true,
    uploadAvatar: async () => ({
      url: 'https://res.cloudinary.com/demo/new.png',
      publicId: 'marketpulse/avatars/new_id',
    }),
    deleteAvatar: async (publicId) => {
      deletedPublicId = publicId;
    },
  });

  const upRes = createMockRes();
  const upNext = createNextCapture();
  await uploadHandler(
    { user: { _id: storedUser._id }, body: VALID_PNG, headers: { 'content-type': 'image/png' } },
    upRes,
    upNext.next
  );
  assert.equal(upNext.error, null);
  assert.equal(upRes.statusCode, 200);
  assert.equal(upRes.body.user.avatarUrl, 'https://res.cloudinary.com/demo/new.png');
  assert.equal('avatarPublicId' in upRes.body.user, false);
  assert.equal(deletedPublicId, 'marketpulse/avatars/old_id');

  // Remove avatar clears URL and deletes current publicId
  const deleteHandler = createDeleteAvatarHandler({
    UserModel,
    deleteAvatar: async (publicId) => {
      deletedPublicId = publicId;
    },
  });
  const delRes = createMockRes();
  const delNext = createNextCapture();
  await deleteHandler({ user: { _id: storedUser._id } }, delRes, delNext.next);
  assert.equal(delNext.error, null);
  assert.equal(delRes.statusCode, 200);
  assert.equal(delRes.body.user.avatarUrl, '');
  assert.equal(deletedPublicId, 'marketpulse/avatars/new_id');

  // Logger redaction covers Cloudinary keys
  const redacted = redactSensitive({
    cloudinaryApiKey: 'key-123',
    cloudinaryApiSecret: 'secret-456',
  });
  assert.equal(redacted.cloudinaryApiKey, '[REDACTED]');
  assert.equal(redacted.cloudinaryApiSecret, '[REDACTED]');
});
