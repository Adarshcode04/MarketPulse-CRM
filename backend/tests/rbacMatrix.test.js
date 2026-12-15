import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';

const { default: env } = await import('../config/env.js');
const { default: User } = await import('../models/User.js');
const { default: Notification } = await import('../models/Notification.js');
const { authenticate, authorize } = await import('../middleware/authMiddleware.js');
const { register, updateProfile } = await import('../controllers/authController.js');
const { markNotificationAsRead } = await import('../controllers/notificationController.js');
const { generateToken } = await import('../utils/token.js');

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

test('authenticate rejects missing, invalid, expired, inactive, and pre-password-change JWTs', async () => {
  // 1. Missing Bearer header
  const missingNext = createNextCapture();
  await authenticate({ headers: {} }, createMockRes(), missingNext.next);
  assert.equal(missingNext.error?.statusCode, 401);

  // 2. Invalid JWT
  const invalidNext = createNextCapture();
  await authenticate({ headers: { authorization: 'Bearer not.a.jwt' } }, createMockRes(), invalidNext.next);
  assert.equal(invalidNext.error?.statusCode, 401);

  // 3. Expired JWT
  const expiredToken = jwt.sign(
    { id: '507f1f77bcf86cd799439011', role: 'Sales Representative' },
    env.jwtSecret,
    { expiresIn: -10 }
  );
  const expiredNext = createNextCapture();
  await authenticate({ headers: { authorization: `Bearer ${expiredToken}` } }, createMockRes(), expiredNext.next);
  assert.equal(expiredNext.error?.statusCode, 401);
  assert.match(expiredNext.error?.message || '', /expired/i);

  // Mock User.findById safely in try/finally
  const originalFindById = User.findById;
  try {
    const validToken = generateToken({
      _id: '507f1f77bcf86cd799439011',
      role: 'Sales Representative',
      email: 'rep@example.com',
      name: 'Rep User',
    });

    // 4. Inactive user -> 403
    User.findById = async () => ({ _id: '507f1f77bcf86cd799439011', role: 'Sales Representative', status: 'Inactive' });
    const inactiveNext = createNextCapture();
    await authenticate({ headers: { authorization: `Bearer ${validToken}` } }, createMockRes(), inactiveNext.next);
    assert.equal(inactiveNext.error?.statusCode, 403);

    // 5. JWT issued before passwordChangedAt -> 401
    User.findById = async () => ({
      _id: '507f1f77bcf86cd799439011',
      role: 'Sales Representative',
      status: 'Active',
      passwordChangedAt: new Date(Date.now() + 60_000),
    });
    const staleNext = createNextCapture();
    await authenticate({ headers: { authorization: `Bearer ${validToken}` } }, createMockRes(), staleNext.next);
    assert.equal(staleNext.error?.statusCode, 401);

    // 6. Active valid user -> attaches req.user
    const activeUser = { _id: '507f1f77bcf86cd799439011', role: 'Admin', status: 'Active', passwordChangedAt: null };
    User.findById = async () => activeUser;
    const req = { headers: { authorization: `Bearer ${validToken}` } };
    const okNext = createNextCapture();
    await authenticate(req, createMockRes(), okNext.next);
    assert.equal(okNext.called, true);
    assert.equal(okNext.error, null);
    assert.equal(req.user, activeUser);
  } finally {
    User.findById = originalFindById;
  }
});

test('authorize enforces permission matrix across Admin, Manager, Marketing, Sales Rep, and missing roles', () => {
  const adminOnly = authorize('Admin');
  const managerOrAdmin = authorize('Admin', 'Sales Manager');
  const campaignWriters = authorize('Admin', 'Sales Manager', 'Marketing Manager');
  const crmWriters = authorize('Admin', 'Sales Manager', 'Marketing Manager', 'Sales Representative');

  // Missing role information -> 403
  const missingRoleNext = createNextCapture();
  adminOnly({ user: { _id: '1' } }, createMockRes(), missingRoleNext.next);
  assert.equal(missingRoleNext.error?.statusCode, 403);

  // Sales Representative: allowed on CRM writers, blocked on Admin, Delete, and Campaign write routes
  const repCrmNext = createNextCapture();
  crmWriters({ user: { role: 'Sales Representative' } }, createMockRes(), repCrmNext.next);
  assert.equal(repCrmNext.error, null);

  for (const guard of [adminOnly, managerOrAdmin, campaignWriters]) {
    const blockedNext = createNextCapture();
    guard({ user: { role: 'Sales Representative' } }, createMockRes(), blockedNext.next);
    assert.equal(blockedNext.error?.statusCode, 403);
  }

  // Marketing Manager: allowed on campaigns, blocked on Admin-only and Delete routes
  const mktCampaignNext = createNextCapture();
  campaignWriters({ user: { role: 'Marketing Manager' } }, createMockRes(), mktCampaignNext.next);
  assert.equal(mktCampaignNext.error, null);

  for (const guard of [adminOnly, managerOrAdmin]) {
    const blockedNext = createNextCapture();
    guard({ user: { role: 'Marketing Manager' } }, createMockRes(), blockedNext.next);
    assert.equal(blockedNext.error?.statusCode, 403);
  }

  // Sales Manager: allowed on manager routes, blocked on Admin-only User Management
  const mgrNext = createNextCapture();
  managerOrAdmin({ user: { role: 'Sales Manager' } }, createMockRes(), mgrNext.next);
  assert.equal(mgrNext.error, null);

  const mgrAdminNext = createNextCapture();
  adminOnly({ user: { role: 'Sales Manager' } }, createMockRes(), mgrAdminNext.next);
  assert.equal(mgrAdminNext.error?.statusCode, 403);

  // Admin: allowed on all guards
  for (const guard of [adminOnly, managerOrAdmin, campaignWriters, crmWriters]) {
    const adminNext = createNextCapture();
    guard({ user: { role: 'Admin' } }, createMockRes(), adminNext.next);
    assert.equal(adminNext.error, null);
  }
});

test('role assignment and profile privilege-escalation protections block invalid/admin roles', async () => {
  const adminRegNext = createNextCapture();
  await register(
    { body: { name: 'Test', email: 'a@b.com', password: 'Password123', role: 'Admin' } },
    createMockRes(),
    adminRegNext.next
  );
  assert.equal(adminRegNext.error?.statusCode, 403);

  const invalidRoleNext = createNextCapture();
  await register(
    { body: { name: 'Test', email: 'a@b.com', password: 'Password123', role: 'SuperUser' } },
    createMockRes(),
    invalidRoleNext.next
  );
  assert.equal(invalidRoleNext.error?.statusCode, 400);

  for (const field of ['role', 'status', 'password']) {
    const tamperNext = createNextCapture();
    await updateProfile(
      { user: { _id: '507f1f77bcf86cd799439011' }, body: { [field]: 'Admin' } },
      createMockRes(),
      tamperNext.next
    );
    assert.equal(tamperNext.error?.statusCode, 403);
  }
});

test('object-level authorization blocks reading/modifying another user notification', async () => {
  const originalFindById = Notification.findById;
  try {
    let saved = false;
    Notification.findById = async () => ({
      _id: 'notif-1',
      recipient: 'owner-user-id',
      isRead: false,
      async save() {
        saved = true;
      },
    });

    const otherNext = createNextCapture();
    await markNotificationAsRead(
      { params: { id: 'notif-1' }, user: { _id: 'different-user-id' } },
      createMockRes(),
      otherNext.next
    );
    assert.equal(otherNext.error?.statusCode, 403);
    assert.equal(saved, false);

    const ownerRes = createMockRes();
    const ownerNext = createNextCapture();
    await markNotificationAsRead(
      { params: { id: 'notif-1' }, user: { _id: 'owner-user-id' } },
      ownerRes,
      ownerNext.next
    );
    assert.equal(ownerNext.error, null);
    assert.equal(ownerRes.statusCode, 200);
    assert.equal(saved, true);
  } finally {
    Notification.findById = originalFindById;
  }
});
