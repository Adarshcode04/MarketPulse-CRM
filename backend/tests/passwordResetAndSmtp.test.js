import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';

const {
  generatePasswordResetToken,
  hashPasswordResetToken,
  RESET_TOKEN_EXPIRY_MS,
} = await import('../utils/resetToken.js');
const { isSmtpConfigured, sendPasswordResetEmail } = await import('../services/emailService.js');
const {
  createForgotPasswordHandler,
  createResetPasswordHandler,
} = await import('../controllers/authController.js');
const { createRateLimiter } = await import('../middleware/rateLimitMiddleware.js');
const { redactSensitive } = await import('../utils/logger.js');

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    set(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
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

test('generatePasswordResetToken creates strong random token and SHA-256 hash with 15m TTL', () => {
  const first = generatePasswordResetToken();
  const second = generatePasswordResetToken();

  assert.equal(first.rawToken.length, 64);
  assert.notEqual(first.rawToken, second.rawToken);
  assert.equal(first.tokenHash.length, 64);
  assert.notEqual(first.tokenHash, first.rawToken);
  assert.equal(hashPasswordResetToken(first.rawToken), first.tokenHash);

  const ttlDelta = first.expiresAt.getTime() - Date.now();
  assert.ok(ttlDelta > RESET_TOKEN_EXPIRY_MS - 5000 && ttlDelta <= RESET_TOKEN_EXPIRY_MS + 1000);
});

test('sendPasswordResetEmail validates config, uses injected transporter, and surfaces delivery failures', async () => {
  assert.equal(isSmtpConfigured({}), false);

  const smtpConfig = {
    smtpHost: 'smtp.example.com',
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: 'noreply@example.com',
    smtpPass: 'mock-smtp-secret',
    smtpFrom: 'MarketPulse <noreply@example.com>',
  };
  assert.equal(isSmtpConfigured(smtpConfig), true);

  let sentPayload = null;
  const result = await sendPasswordResetEmail(
    {
      to: 'user@example.com',
      name: 'Test User',
      resetUrl: 'https://marketpulse-crm.netlify.app/reset-password?token=abc',
    },
    {
      config: smtpConfig,
      transportFactory: () => ({
        sendMail: async (mail) => {
          sentPayload = mail;
          return { messageId: 'msg-123', accepted: ['user@example.com'], rejected: [] };
        },
      }),
    }
  );

  assert.equal(result.messageId, 'msg-123');
  assert.equal(sentPayload.to, 'user@example.com');
  assert.match(sentPayload.text, /15 minutes/);

  await assert.rejects(
    () =>
      sendPasswordResetEmail(
        { to: 'user@example.com', name: 'Test', resetUrl: 'https://example.com/reset?token=abc' },
        {
          config: smtpConfig,
          transportFactory: () => ({
            sendMail: async () => {
              throw new Error('SMTP connection refused');
            },
          }),
        }
      ),
    /SMTP connection refused/
  );
});

test('forgotPassword prevents account enumeration and cleans up token if SMTP delivery fails', async () => {
  const baseConfig = {
    passwordResetUrl: 'https://marketpulse-crm.netlify.app/reset-password',
  };

  // Unconfigured SMTP returns 503 uniformly without querying User
  const unconfiguredHandler = createForgotPasswordHandler({
    UserModel: {
      findOne: async () => {
        throw new Error('Should not query User when SMTP is unconfigured');
      },
    },
    smtpConfigured: () => false,
    config: baseConfig,
  });
  const unconfNext = createNextCapture();
  await unconfiguredHandler({ body: { email: 'anyone@example.com' } }, createMockRes(), unconfNext.next);
  assert.equal(unconfNext.error?.statusCode, 503);

  // Unknown email and active email return identical generic 200 message
  let storedTokenHash = null;
  const mockUser = {
    _id: 'user-1',
    name: 'Alice',
    email: 'alice@example.com',
    status: 'Active',
  };
  const workingHandler = createForgotPasswordHandler({
    UserModel: {
      findOne: async ({ email }) => (email === 'alice@example.com' ? mockUser : null),
      updateOne: async (_filter, update) => {
        storedTokenHash = update.$set.resetPasswordTokenHash;
      },
    },
    smtpConfigured: () => true,
    sendResetEmail: async () => ({ messageId: 'ok' }),
    config: baseConfig,
  });

  const unknownRes = createMockRes();
  await workingHandler({ body: { email: 'missing@example.com' } }, unknownRes, createNextCapture().next);
  const knownRes = createMockRes();
  await workingHandler({ body: { email: 'alice@example.com' } }, knownRes, createNextCapture().next);

  assert.equal(unknownRes.statusCode, 200);
  assert.equal(knownRes.statusCode, 200);
  assert.equal(unknownRes.body.message, knownRes.body.message);
  assert.ok(storedTokenHash && storedTokenHash.length === 64);

  // SMTP delivery error clears stored token hash and still returns generic 200 to prevent enumeration
  const originalConsoleError = console.error;
  const loggedErrors = [];
  console.error = (msg) => loggedErrors.push(msg);
  try {
    const failingHandler = createForgotPasswordHandler({
      UserModel: {
        findOne: async () => mockUser,
        updateOne: async (_filter, update) => {
          storedTokenHash = update.$set.resetPasswordTokenHash;
        },
      },
      smtpConfigured: () => true,
      sendResetEmail: async () => {
        throw new Error('SMTP timeout');
      },
      config: baseConfig,
    });
    const failRes = createMockRes();
    const failNext = createNextCapture();
    await failingHandler({ body: { email: 'alice@example.com' } }, failRes, failNext.next);
    assert.equal(failNext.error, null);
    assert.equal(failRes.statusCode, 200);
    assert.equal(failRes.body.message, knownRes.body.message);
    assert.equal(storedTokenHash, null);
    assert.equal(loggedErrors.length, 1);
  } finally {
    console.error = originalConsoleError;
  }
});

test('resetPassword enforces expiration, single-use, validation, and bcrypt hashing', async () => {
  const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken(15 * 60 * 1000);
  const record = {
    _id: 'user-1',
    password: '',
    passwordChangedAt: null,
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: expiresAt,
    async save() {
      const salt = await bcrypt.genSalt(4);
      this.password = await bcrypt.hash(this.password, salt);
    },
  };

  const handler = createResetPasswordHandler({
    UserModel: {
      findOneAndUpdate: async (filter, update) => {
        const notExpired =
          record.resetPasswordExpiresAt &&
          record.resetPasswordExpiresAt.getTime() > filter.resetPasswordExpiresAt.$gt.getTime();
        if (record.resetPasswordTokenHash === filter.resetPasswordTokenHash && notExpired) {
          record.resetPasswordTokenHash = update.$set.resetPasswordTokenHash;
          record.resetPasswordExpiresAt = update.$set.resetPasswordExpiresAt;
          return record;
        }
        return null;
      },
    },
  });

  // Invalid token rejected
  const badNext = createNextCapture();
  await handler({ body: { token: 'wrong-token', newPassword: 'NewPassword123' } }, createMockRes(), badNext.next);
  assert.equal(badNext.error?.statusCode, 400);

  // Valid token succeeds once and hashes password
  const okRes = createMockRes();
  const okNext = createNextCapture();
  await handler(
    { body: { token: rawToken, newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' } },
    okRes,
    okNext.next
  );
  assert.equal(okNext.error, null);
  assert.equal(okRes.statusCode, 200);
  assert.ok(record.passwordChangedAt instanceof Date);
  assert.equal(await bcrypt.compare('NewPassword123', record.password), true);
  assert.equal(record.resetPasswordTokenHash, null);

  // Reusing same token fails (single-use)
  const reuseNext = createNextCapture();
  await handler(
    { body: { token: rawToken, newPassword: 'AnotherPassword123' } },
    createMockRes(),
    reuseNext.next
  );
  assert.equal(reuseNext.error?.statusCode, 400);

  // Expired token rejected
  const expired = generatePasswordResetToken(-1000);
  record.resetPasswordTokenHash = expired.tokenHash;
  record.resetPasswordExpiresAt = expired.expiresAt;
  const expiredNext = createNextCapture();
  await handler(
    { body: { token: expired.rawToken, newPassword: 'NewPassword123' } },
    createMockRes(),
    expiredNext.next
  );
  assert.equal(expiredNext.error?.statusCode, 400);
});

test('auth rate limiter blocks excessive requests and logger redacts SMTP/reset secrets', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2, message: 'Too many requests.' });
  const req = { ip: '127.0.0.99' };

  const n1 = createNextCapture();
  limiter(req, createMockRes(), n1.next);
  assert.equal(n1.error, null);

  const n2 = createNextCapture();
  limiter(req, createMockRes(), n2.next);
  assert.equal(n2.error, null);

  const n3 = createNextCapture();
  limiter(req, createMockRes(), n3.next);
  assert.equal(n3.error?.statusCode, 429);

  const redacted = redactSensitive({
    smtpUser: 'user@example.com',
    smtpPass: 'app-password-123',
    resetToken: 'raw-hex-token',
  });
  assert.equal(redacted.smtpUser, '[REDACTED]');
  assert.equal(redacted.smtpPass, '[REDACTED]');
  assert.equal(redacted.resetToken, '[REDACTED]');
});
