import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/marketpulse_ci_test';
process.env.JWT_SECRET = 'ci-test-jwt-secret-with-more-than-32-chars';
process.env.CORS_ORIGIN = 'https://marketpulse-crm.netlify.app';

const { default: env } = await import('../config/env.js');
const { formatLogEntry, redactSensitive } = await import('../utils/logger.js');
const { requestLogger, resolveRequestId } = await import('../middleware/requestLogger.js');
const { errorHandler } = await import('../middleware/errorHandler.js');
const { getHealth } = await import('../controllers/healthController.js');
const { registerDatabaseEventListeners } = await import('../config/db.js');

function createMockRes() {
  const emitter = new EventEmitter();
  return Object.assign(emitter, {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  });
}

test('redactSensitive and formatLogEntry mask secrets, tokens, URIs, and API keys', () => {
  const payload = {
    password: 'SecretPassword123!',
    authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6IjEifQ.signature123',
    cookie: 'session=abc123',
    geminiApiKey: 'AIzaSyTestExampleKey123456',
    mongoUri: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/marketpulse',
    nested: {
      note: 'Connected using mongodb+srv://admin:pw@cluster0.example.net/db with AIzaSyFakeKey99999',
    },
  };

  const redacted = redactSensitive(payload);
  assert.equal(redacted.password, '[REDACTED]');
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.cookie, '[REDACTED]');
  assert.equal(redacted.geminiApiKey, '[REDACTED]');
  assert.equal(redacted.mongoUri, '[REDACTED]');
  assert.equal(redacted.nested.note.includes('admin:pw'), false);
  assert.equal(redacted.nested.note.includes('AIzaSyFakeKey99999'), false);
  assert.match(redacted.nested.note, /\[REDACTED_URI\]/);
  assert.match(redacted.nested.note, /\[REDACTED_API_KEY\]/);

  const line = formatLogEntry('INFO', 'Auth check with Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6IjEifQ.sig', {
    token: 'abc',
  });
  assert.match(line, /\[INFO\]/);
  assert.equal(line.includes('eyJhbGciOiJIUzI1NiJ9'), false);
  assert.equal(line.includes('"token":"abc"'), false);
});

test('requestLogger generates requestId, sets X-Request-Id, and logs route without query secrets', () => {
  assert.equal(resolveRequestId({ headers: { 'x-request-id': 'req-1234-valid' } }), 'req-1234-valid');
  const generated = resolveRequestId({ headers: { 'x-request-id': 'bad space\nheader' } });
  assert.match(generated, /^[0-9a-f-]{36}$/i);

  const originalLog = console.log;
  const logged = [];
  console.log = (msg) => logged.push(msg);

  try {
    const req = {
      method: 'GET',
      originalUrl: '/api/companies?token=secretQueryToken',
      headers: {},
    };
    const res = createMockRes();
    let nextCalled = false;

    requestLogger(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.ok(req.requestId);
    assert.equal(res.headers['x-request-id'], req.requestId);

    res.statusCode = 200;
    res.emit('finish');

    assert.equal(logged.length, 1);
    assert.match(logged[0], /\[INFO\] HTTP request completed/);
    assert.match(logged[0], /"route":"\/api\/companies"/);
    assert.equal(logged[0].includes('secretQueryToken'), false);
  } finally {
    console.log = originalLog;
  }
});

test('errorHandler logs unexpected 500 errors once and sanitizes production responses', () => {
  const originalNodeEnv = env.nodeEnv;
  const originalError = console.error;
  const loggedErrors = [];
  console.error = (msg) => loggedErrors.push(msg);

  try {
    env.nodeEnv = 'production';
    const res = createMockRes();
    const err = new Error('Sensitive internal DB detail mongodb://user:pw@host/db');

    errorHandler(
      err,
      { requestId: 'req-err-1', method: 'GET', originalUrl: '/api/leads' },
      res,
      () => {},
    );

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Internal Server Error');
    assert.equal(res.body.requestId, 'req-err-1');
    assert.equal('stack' in res.body, false);
    assert.equal(loggedErrors.length, 1);
    assert.match(loggedErrors[0], /\[ERROR\] Unhandled server error/);
    assert.equal(loggedErrors[0].includes('user:pw'), false);

    // Operational 400 error should not trigger ERROR logging
    const opRes = createMockRes();
    const opErr = Object.assign(new Error('Invalid email format'), { statusCode: 400 });
    errorHandler(opErr, { requestId: 'req-op-1', method: 'POST', originalUrl: '/api/auth/login' }, opRes, () => {});
    assert.equal(opRes.statusCode, 400);
    assert.equal(opRes.body.message, 'Invalid email format');
    assert.equal(loggedErrors.length, 1);
  } finally {
    env.nodeEnv = originalNodeEnv;
    console.error = originalError;
  }
});

test('getHealth reports status accurately and hides infrastructure metadata in production', () => {
  const originalNodeEnv = env.nodeEnv;
  const descriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

  try {
    env.nodeEnv = 'production';
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });

    const okRes = createMockRes();
    getHealth({}, okRes);
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.status, 'ok');
    assert.equal(okRes.body.database.status, 'connected');
    assert.equal('host' in okRes.body.database, false);
    assert.equal('name' in okRes.body.database, false);

    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 0,
    });

    const downRes = createMockRes();
    getHealth({}, downRes);
    assert.equal(downRes.statusCode, 503);
    assert.equal(downRes.body.status, 'degraded');
    assert.equal(downRes.body.database.status, 'disconnected');
  } finally {
    env.nodeEnv = originalNodeEnv;
    if (descriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', descriptor);
    }
  }
});

test('registerDatabaseEventListeners logs connected, disconnected, reconnected, and redacted errors', () => {
  const originalLog = console.log;
  const originalWarn = console.warn;
  const originalError = console.error;
  const infoLogs = [];
  const warnLogs = [];
  const errorLogs = [];

  console.log = (m) => infoLogs.push(m);
  console.warn = (m) => warnLogs.push(m);
  console.error = (m) => errorLogs.push(m);

  try {
    const mockConn = Object.assign(new EventEmitter(), {
      host: 'cluster0.example.mongodb.net',
      name: 'marketpulse',
    });

    registerDatabaseEventListeners(mockConn);
    mockConn.emit('connected');
    mockConn.emit('disconnected');
    mockConn.emit('reconnected');
    mockConn.emit('error', new Error('Failed connecting to mongodb+srv://user:secret@cluster0.net/db'));

    assert.equal(infoLogs.length, 2);
    assert.match(infoLogs[0], /MongoDB connected/);
    assert.match(infoLogs[1], /MongoDB reconnected/);
    assert.equal(warnLogs.length, 1);
    assert.match(warnLogs[0], /MongoDB disconnected/);
    assert.equal(errorLogs.length, 1);
    assert.equal(errorLogs[0].includes('user:secret'), false);
    assert.match(errorLogs[0], /\[REDACTED_URI\]/);
  } finally {
    console.log = originalLog;
    console.warn = originalWarn;
    console.error = originalError;
  }
});
