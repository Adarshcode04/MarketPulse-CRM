import test from 'node:test';
import assert from 'node:assert/strict';

// Configure isolated test environment before loading backend modules
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';
process.env.GEMINI_API_KEY = '';

const { default: env, validateEnv } = await import('../config/env.js');
const { generateToken, verifyToken, sanitizeUser } = await import('../utils/token.js');
const { authorize } = await import('../middleware/authMiddleware.js');
const { register, updateProfile } = await import('../controllers/authController.js');
const { generateWithGemini, extractJsonObject } = await import('../services/aiService.js');
const {
  salesAssistant,
  naturalLanguageSearch,
  generateCampaignDraft,
} = await import('../controllers/aiController.js');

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
  let called = false;
  let error = null;
  const next = (err) => {
    called = true;
    error = err ?? null;
  };
  return {
    next,
    get called() {
      return called;
    },
    get error() {
      return error;
    },
  };
}

test('validateEnv enforces production secret length and CORS_ORIGIN', () => {
  const original = {
    nodeEnv: env.nodeEnv,
    jwtSecret: env.jwtSecret,
    corsOrigin: env.corsOrigin,
    mongoUri: env.mongoUri,
    envCorsOrigin: process.env.CORS_ORIGIN,
    envClientUrl: process.env.CLIENT_URL,
  };

  try {
    env.nodeEnv = 'production';
    env.mongoUri = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
    env.jwtSecret = 'too-short';
    process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';
    assert.throws(() => validateEnv(), /32/i);

    env.jwtSecret = 'valid-production-secret-at-least-32-characters-long';
    delete process.env.CORS_ORIGIN;
    delete process.env.CLIENT_URL;
    assert.throws(() => validateEnv(), /CORS_ORIGIN|CLIENT_URL/i);

    process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';
    assert.doesNotThrow(() => validateEnv());
  } finally {
    env.nodeEnv = original.nodeEnv;
    env.jwtSecret = original.jwtSecret;
    env.corsOrigin = original.corsOrigin;
    env.mongoUri = original.mongoUri;
    if (original.envCorsOrigin === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = original.envCorsOrigin;
    }
    if (original.envClientUrl === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = original.envClientUrl;
    }
  }
});

test('JWT generation, verification, and user sanitization work as expected', () => {
  const user = {
    _id: '507f1f77bcf86cd799439011',
    name: 'CI Tester',
    email: 'ci@example.com',
    role: 'Sales Manager',
    status: 'Active',
    password: 'hashed-password-should-not-leak',
  };

  const token = generateToken(user);
  assert.equal(typeof token, 'string');
  assert.ok(token.split('.').length === 3);

  const decoded = verifyToken(token);
  assert.equal(decoded.id || decoded.sub || decoded._id, user._id);
  assert.equal(decoded.role, 'Sales Manager');

  assert.throws(() => verifyToken('invalid.token.value'));

  const sanitized = sanitizeUser(user);
  assert.equal('password' in sanitized, false);
  assert.equal(sanitized.email, 'ci@example.com');
  assert.equal(sanitized.role, 'Sales Manager');
});

test('authorize middleware enforces authentication and RBAC roles', () => {
  const adminOnly = authorize('Admin');

  const unauthNext = createNextCapture();
  adminOnly({}, createMockRes(), unauthNext.next);
  assert.equal(unauthNext.called, true);
  assert.equal(unauthNext.error?.statusCode, 401);

  const repNext = createNextCapture();
  adminOnly({ user: { role: 'Sales Representative' } }, createMockRes(), repNext.next);
  assert.equal(repNext.called, true);
  assert.equal(repNext.error?.statusCode, 403);
  assert.match(repNext.error?.message || '', /Access denied/i);

  const adminNext = createNextCapture();
  adminOnly({ user: { role: 'Admin' } }, createMockRes(), adminNext.next);
  assert.equal(adminNext.called, true);
  assert.equal(adminNext.error, null);
});

test('authController blocks Admin self-registration and profile privilege escalation', async () => {
  const missingFieldsNext = createNextCapture();
  await register({ body: { email: 'incomplete@example.com' } }, createMockRes(), missingFieldsNext.next);
  assert.equal(missingFieldsNext.error?.statusCode, 400);

  const adminRegNext = createNextCapture();
  await register(
    {
      body: {
        name: 'Rogue Admin',
        email: 'rogue@example.com',
        password: 'StrongPassword123!',
        role: 'Admin',
      },
    },
    createMockRes(),
    adminRegNext.next,
  );
  assert.equal(adminRegNext.error?.statusCode, 403);

  for (const field of ['role', 'status', 'password']) {
    const tamperNext = createNextCapture();
    await updateProfile(
      {
        user: { _id: '507f1f77bcf86cd799439011' },
        body: { [field]: 'tampered' },
      },
      createMockRes(),
      tamperNext.next,
    );
    assert.equal(tamperNext.error?.statusCode, 403);
  }
});

test('aiService safely handles missing API key, failed upstream fetch, and JSON extraction', async () => {
  const parsed = extractJsonObject('```json\n{"summary":"Test","score":90}\n```');
  assert.deepEqual(parsed, { summary: 'Test', score: 90 });

  const originalKey = env.geminiApiKey;
  const originalFetch = globalThis.fetch;

  try {
    env.geminiApiKey = '';
    const noKeyResult = await generateWithGemini('Summarize Acme Corp');
    assert.equal(noKeyResult.ok, false);

    env.geminiApiKey = 'fake-ci-key';
    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: 'Service Unavailable' } }),
    });
    const failedFetchResult = await generateWithGemini('Summarize Acme Corp');
    assert.equal(failedFetchResult.ok, false);
  } finally {
    env.geminiApiKey = originalKey;
    globalThis.fetch = originalFetch;
  }
});

test('aiController validates inputs and falls back deterministically when Gemini is unavailable', async () => {
  const originalKey = env.geminiApiKey;
  env.geminiApiKey = '';

  try {
    const badAssistantNext = createNextCapture();
    await salesAssistant({ body: { question: '  ' }, user: { _id: '1' } }, createMockRes(), badAssistantNext.next);
    assert.equal(badAssistantNext.error?.statusCode, 400);

    const badSearchNext = createNextCapture();
    await naturalLanguageSearch({ body: { query: '' }, user: { _id: '1' } }, createMockRes(), badSearchNext.next);
    assert.equal(badSearchNext.error?.statusCode, 400);

    const badCampaignNext = createNextCapture();
    await generateCampaignDraft({ body: { goal: '' }, user: { _id: '1' } }, createMockRes(), badCampaignNext.next);
    assert.equal(badCampaignNext.error?.statusCode, 400);

    const assistantRes = createMockRes();
    const assistantNext = createNextCapture();
    await salesAssistant(
      { body: { question: 'Draft a follow-up email for an enterprise VP' }, user: { _id: '1' } },
      assistantRes,
      assistantNext.next,
    );
    assert.equal(assistantNext.error, null);
    assert.equal(assistantRes.statusCode, 200);
    assert.equal(assistantRes.body?.success, true);
    assert.equal(assistantRes.body?.source, 'deterministic-fallback');

    const campaignRes = createMockRes();
    const campaignNext = createNextCapture();
    await generateCampaignDraft(
      { body: { goal: 'Expand mid-market fintech pipeline' }, user: { _id: '1' } },
      campaignRes,
      campaignNext.next,
    );
    assert.equal(campaignNext.error, null);
    assert.equal(campaignRes.statusCode, 200);
    assert.equal(campaignRes.body?.success, true);
    assert.equal(campaignRes.body?.source, 'deterministic-fallback');
  } finally {
    env.geminiApiKey = originalKey;
  }
});
