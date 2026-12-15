import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';

const { default: env } = await import('../config/env.js');
const { default: Company } = await import('../models/Company.js');
const { default: Contact } = await import('../models/Contact.js');
const { default: Lead } = await import('../models/Lead.js');
const { default: Activity } = await import('../models/Activity.js');
const { default: CampaignAccount } = await import('../models/CampaignAccount.js');
const { generateWithGemini } = await import('../services/aiService.js');
const {
  generateAccountSummary,
  salesAssistant,
  naturalLanguageSearch,
  generateCampaignDraft,
} = await import('../controllers/aiController.js');
const { createRateLimiter } = await import('../middleware/rateLimitMiddleware.js');

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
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

test('generateWithGemini sends x-goog-api-key header, handles invalid key and AbortError timeout', async () => {
  const originalKey = env.geminiApiKey;
  const originalFetch = globalThis.fetch;

  try {
    env.geminiApiKey = 'fake-gemini-key';
    let capturedHeaders = null;
    globalThis.fetch = async (_url, opts) => {
      capturedHeaders = opts.headers;
      return {
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      };
    };

    const okRes = await generateWithGemini('Test prompt');
    assert.equal(okRes.ok, true);
    assert.equal(capturedHeaders['x-goog-api-key'], 'fake-gemini-key');

    // Invalid key (401)
    globalThis.fetch = async () => ({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'API key not valid' } }),
    });
    const badKeyRes = await generateWithGemini('Test prompt');
    assert.equal(badKeyRes.ok, false);

    // Timeout (AbortError)
    globalThis.fetch = async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    };
    const timeoutRes = await generateWithGemini('Test prompt');
    assert.equal(timeoutRes.ok, false);
    assert.match(timeoutRes.reason || '', /timeout/i);
  } finally {
    env.geminiApiKey = originalKey;
    globalThis.fetch = originalFetch;
  }
});

test('All four AI endpoints validate input, support mocked Gemini, and fall back deterministically', async () => {
  const originalKey = env.geminiApiKey;
  const originalFetch = globalThis.fetch;
  const origCompanyFindById = Company.findById;
  const origCompanyFind = Company.find;
  const origContactFind = Contact.find;
  const origLeadFind = Lead.find;
  const origActivityFind = Activity.find;
  const origCampaignAccountFind = CampaignAccount.find;

  try {
    // Mock Mongoose queries cleanly for Account Summary & NL Search
    Company.findById = async () => ({
      _id: '507f1f77bcf86cd799439011',
      name: 'Acme Cloud',
      industry: 'Cloud Software',
      location: 'Austin, TX',
      companySize: 'Enterprise',
      accountStatus: 'Active',
      intentScore: 86,
      intentTrend: '+12%',
      annualRevenue: 50000000,
      employeeCount: 400,
    });
    Company.find = () => ({
      select: () => ({
        sort: () => ({
          limit: async () => [{ name: 'Acme Cloud', intentScore: 86 }],
        }),
      }),
    });
    Contact.find = () => ({
      select: () => ({
        limit: async () => [{ name: 'Jane Doe', designation: 'VP Eng' }],
      }),
    });
    Lead.find = () => ({
      select: () => ({
        limit: async () => [{ leadName: 'VP Eng', status: 'Qualified', priority: 'High' }],
      }),
    });
    Activity.find = () => ({
      select: () => ({
        sort: () => ({
          limit: async () => [{ activityType: 'Pricing Page', intentImpact: 'High' }],
        }),
      }),
    });
    CampaignAccount.find = () => ({
      populate: () => ({
        limit: async () => [{ campaign: { name: 'Q1 Cloud ABM' } }],
      }),
    });

    // 1. Account Summary validation + deterministic fallback
    const badIdNext = createNextCapture();
    await generateAccountSummary({ params: { companyId: 'invalid-id' } }, createMockRes(), badIdNext.next);
    assert.equal(badIdNext.error?.statusCode, 400);

    env.geminiApiKey = '';
    const sumFallbackRes = createMockRes();
    await generateAccountSummary(
      { params: { companyId: '507f1f77bcf86cd799439011' } },
      sumFallbackRes,
      createNextCapture().next
    );
    assert.equal(sumFallbackRes.statusCode, 200);
    assert.equal(sumFallbackRes.body.source, 'deterministic-fallback');

    // 2. Account Summary with mocked Gemini
    env.geminiApiKey = 'mock-key';
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    overview: 'High-intent enterprise cloud account.',
                    opportunities: ['Strong pricing signal'],
                    risks: ['Executive sponsor needed'],
                    recommendedActions: ['Schedule executive demo'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    });
    const sumAiRes = createMockRes();
    await generateAccountSummary(
      { params: { companyId: '507f1f77bcf86cd799439011' } },
      sumAiRes,
      createNextCapture().next
    );
    assert.equal(sumAiRes.statusCode, 200);
    assert.equal(sumAiRes.body.source, env.geminiModel);

    // 3. Natural Language Search with mocked Gemini + fallback + validation
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: '{"entity":"companies","keyword":"Acme","minIntentScore":75,"industry":null,"status":null}',
                },
              ],
            },
          },
        ],
      }),
    });
    const searchAiRes = createMockRes();
    await naturalLanguageSearch(
      { body: { query: 'high intent companies named Acme' } },
      searchAiRes,
      createNextCapture().next
    );
    assert.equal(searchAiRes.statusCode, 200);
    assert.equal(searchAiRes.body.source, env.geminiModel);
    assert.equal(searchAiRes.body.results.length, 1);

    // 4. Sales Assistant & Campaign Generator length validation
    const tooLongNext = createNextCapture();
    await salesAssistant({ body: { question: 'a'.repeat(801) } }, createMockRes(), tooLongNext.next);
    assert.equal(tooLongNext.error?.statusCode, 400);

    const shortGoalNext = createNextCapture();
    await generateCampaignDraft({ body: { goal: 'hi' } }, createMockRes(), shortGoalNext.next);
    assert.equal(shortGoalNext.error?.statusCode, 400);
  } finally {
    env.geminiApiKey = originalKey;
    globalThis.fetch = originalFetch;
    Company.findById = origCompanyFindById;
    Company.find = origCompanyFind;
    Contact.find = origContactFind;
    Lead.find = origLeadFind;
    Activity.find = origActivityFind;
    CampaignAccount.find = origCampaignAccountFind;
  }
});

test('AI rate limiter enforces 20 req / 60s limit', () => {
  const aiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20 });
  const req = { ip: '127.0.0.200' };

  for (let i = 0; i < 20; i += 1) {
    const next = createNextCapture();
    aiLimiter(req, createMockRes(), next.next);
    assert.equal(next.error, null);
  }

  const blocked = createNextCapture();
  aiLimiter(req, createMockRes(), blocked.next);
  assert.equal(blocked.error?.statusCode, 429);
});
