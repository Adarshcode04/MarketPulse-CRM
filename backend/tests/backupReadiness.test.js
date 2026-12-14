import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  evaluateBackupReadiness,
  formatReadinessReport,
  validateMongoScheme,
} from '../scripts/verifyBackupReadiness.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

test('validateMongoScheme checks scheme without returning secrets', () => {
  assert.deepEqual(validateMongoScheme(''), { configured: false, validScheme: false });
  assert.deepEqual(validateMongoScheme('https://example.com'), { configured: true, validScheme: false });
  assert.deepEqual(
    validateMongoScheme('mongodb+srv://user:SuperSecret123@cluster0.example.mongodb.net/marketpulse'),
    { configured: true, validScheme: true }
  );
});

test('evaluateBackupReadiness never leaks URIs or credentials and handles missing env safely', () => {
  const secretUri = 'mongodb+srv://test_user:SuperSecretPassword999@cluster0.example.net/marketpulse';

  const checksWithUri = evaluateBackupReadiness({
    envVars: { MONGO_URI: secretUri },
    repoRoot: REPO_ROOT,
    checkCommand: () => true,
  });
  const reportWithUri = formatReadinessReport(checksWithUri);

  assert.equal(reportWithUri.includes('SuperSecretPassword999'), false);
  assert.equal(reportWithUri.includes('test_user'), false);
  assert.equal(reportWithUri.includes('cluster0.example.net'), false);
  assert.match(reportWithUri, /\[PASS\] MongoDB URI environment variable/);
  assert.match(reportWithUri, /\[PASS\] MongoDB URI scheme format/);
  assert.match(reportWithUri, /\[NOT VERIFIED\] MongoDB Atlas automated backup status/);

  const checksMissingEnv = evaluateBackupReadiness({
    envVars: {},
    repoRoot: REPO_ROOT,
    checkCommand: () => false,
  });
  const reportMissingEnv = formatReadinessReport(checksMissingEnv);

  assert.match(reportMissingEnv, /\[NOT VERIFIED\] MongoDB URI environment variable/);
  assert.match(reportMissingEnv, /\[NOT VERIFIED\] MongoDB URI scheme format/);
  assert.match(reportMissingEnv, /\[WARN\] MongoDB Database Tools/);

  const checksInvalidScheme = evaluateBackupReadiness({
    envVars: { MONGODB_URI: 'postgres://user:LeakCheck@localhost:5432/db' },
    repoRoot: REPO_ROOT,
    checkCommand: () => false,
  });
  const reportInvalidScheme = formatReadinessReport(checksInvalidScheme);

  assert.equal(reportInvalidScheme.includes('LeakCheck'), false);
  assert.match(reportInvalidScheme, /\[WARN\] MongoDB URI scheme format/);
});

test('.gitignore excludes backup directories and archive extensions without ignoring source files', () => {
  const ignoredSamples = [
    'backups/marketpulse.archive.gz',
    'dump/marketpulse/users.bson',
    'marketpulse.archive.gz',
    'marketpulse.archive.enc',
    'marketpulse.archive.gpg',
    'marketpulse.archive.age',
  ];

  const ignoredResult = spawnSync('git', ['check-ignore', '--no-index', ...ignoredSamples], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    windowsHide: true,
  });

  assert.equal(ignoredResult.status, 0);
  for (const sample of ignoredSamples) {
    assert.ok(
      ignoredResult.stdout.includes(sample),
      `Expected ${sample} to be matched by .gitignore`
    );
  }

  const sourceSamples = [
    'backend/scripts/verifyBackupReadiness.js',
    'docs/backup-recovery.md',
    'frontend/src/App.jsx',
  ];

  const sourceResult = spawnSync('git', ['check-ignore', '--no-index', ...sourceSamples], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    windowsHide: true,
  });

  // git check-ignore exits 1 when none of the paths are ignored
  assert.equal(sourceResult.status, 1);
});
