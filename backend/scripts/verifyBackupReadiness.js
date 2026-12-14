import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..', '..');

const REQUIRED_IGNORE_PATTERNS = ['backups/', 'dump/', '*.archive', '*.enc'];
const BACKUP_DIRS = ['backups', 'backup', 'dump'];
const ARCHIVE_EXTENSIONS = ['.archive', '.archive.gz', '.bson', '.bson.gz', '.enc', '.gpg', '.age'];

export function isCommandAvailable(command, platform = process.platform) {
  const locator = platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(locator, [command], {
    stdio: 'ignore',
    windowsHide: true,
  });
  return result.status === 0;
}

export function validateMongoScheme(uri) {
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    return { configured: false, validScheme: false };
  }
  const trimmed = uri.trim();
  const validScheme =
    trimmed.startsWith('mongodb://') || trimmed.startsWith('mongodb+srv://');
  return { configured: true, validScheme };
}

function findMatchingArchives(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => ARCHIVE_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext)));
}

export function evaluateBackupReadiness({
  envVars = process.env,
  repoRoot = DEFAULT_REPO_ROOT,
  checkCommand = isCommandAvailable,
} = {}) {
  const checks = [];
  const rawUri = envVars.MONGO_URI || envVars.MONGODB_URI || '';
  const { configured, validScheme } = validateMongoScheme(rawUri);

  // 1. MONGO_URI / MONGODB_URI presence (never print URI value)
  checks.push({
    name: 'MongoDB URI environment variable',
    status: configured ? 'PASS' : 'NOT VERIFIED',
    detail: configured
      ? 'MONGO_URI or MONGODB_URI is set in the current environment (value redacted).'
      : 'MONGO_URI / MONGODB_URI is not set in the current shell environment.',
  });

  // 2. MongoDB URI scheme validation
  checks.push({
    name: 'MongoDB URI scheme format',
    status: !configured ? 'NOT VERIFIED' : validScheme ? 'PASS' : 'WARN',
    detail: !configured
      ? 'Skipped scheme check because no URI is set in the current environment.'
      : validScheme
        ? 'URI starts with a valid mongodb:// or mongodb+srv:// scheme.'
        : 'Configured URI does not start with mongodb:// or mongodb+srv://.',
  });

  // 3. MongoDB Database Tools availability (checks PATH only; never executes tools)
  const hasMongodump = Boolean(checkCommand('mongodump'));
  const hasMongorestore = Boolean(checkCommand('mongorestore'));
  checks.push({
    name: 'MongoDB Database Tools (mongodump / mongorestore)',
    status: hasMongodump && hasMongorestore ? 'PASS' : 'WARN',
    detail:
      hasMongodump && hasMongorestore
        ? 'Both mongodump and mongorestore are installed on PATH.'
        : `Missing tools on PATH (mongodump: ${hasMongodump ? 'found' : 'missing'}, mongorestore: ${hasMongorestore ? 'found' : 'missing'}).`,
  });

  // 4. .gitignore backup patterns
  const gitignorePath = path.join(repoRoot, '.gitignore');
  let gitignoreContent = '';
  if (fs.existsSync(gitignorePath)) {
    gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
  }
  const missingPatterns = REQUIRED_IGNORE_PATTERNS.filter(
    (pattern) => !gitignoreContent.includes(pattern)
  );
  checks.push({
    name: 'Backup ignore patterns in .gitignore',
    status: missingPatterns.length === 0 ? 'PASS' : 'WARN',
    detail:
      missingPatterns.length === 0
        ? 'Required backup directory and archive ignore rules are present in .gitignore.'
        : `Missing .gitignore patterns: ${missingPatterns.join(', ')}`,
  });

  // 5. docs/backup-recovery.md existence
  const docPath = path.join(repoRoot, 'docs', 'backup-recovery.md');
  const hasDoc = fs.existsSync(docPath);
  checks.push({
    name: 'Backup & recovery documentation',
    status: hasDoc ? 'PASS' : 'WARN',
    detail: hasDoc
      ? 'docs/backup-recovery.md is present.'
      : 'docs/backup-recovery.md was not found.',
  });

  // 6. Backup directory presence (read-only check)
  const searchRoots = [repoRoot, path.join(repoRoot, 'backend')];
  const existingBackupDirs = [];
  for (const base of searchRoots) {
    for (const dirName of BACKUP_DIRS) {
      const candidate = path.join(base, dirName);
      if (fs.existsSync(candidate)) {
        existingBackupDirs.push(path.relative(repoRoot, candidate));
      }
    }
  }
  checks.push({
    name: 'Local backup directory',
    status: existingBackupDirs.length > 0 ? 'PASS' : 'NOT VERIFIED',
    detail:
      existingBackupDirs.length > 0
        ? `Found local backup directory: ${existingBackupDirs.join(', ')}`
        : 'No local backup directory exists inside the workspace (recommended: store backups off-repo).',
  });

  // 7. Backup archive presence (read-only check)
  const foundArchives = [];
  for (const base of searchRoots) {
    foundArchives.push(...findMatchingArchives(base));
    for (const dirName of BACKUP_DIRS) {
      foundArchives.push(...findMatchingArchives(path.join(base, dirName)));
    }
  }
  checks.push({
    name: 'Local backup archives',
    status: foundArchives.length > 0 ? 'PASS' : 'NOT VERIFIED',
    detail:
      foundArchives.length > 0
        ? `Detected ${foundArchives.length} local archive file(s).`
        : 'No local backup archives present (expected for read-only preparation phase).',
  });

  // 8. Atlas dashboard snapshot status (cannot be checked without Atlas auth)
  checks.push({
    name: 'MongoDB Atlas automated backup status',
    status: 'NOT VERIFIED',
    detail: 'Atlas dashboard/API access is not available from this CLI; inspect Atlas Cluster0 -> Backup manually.',
  });

  return checks;
}

export function formatReadinessReport(checks) {
  const lines = ['MarketPulse CRM — Read-Only Backup Readiness Report', ''];
  for (const check of checks) {
    lines.push(`[${check.status}] ${check.name}: ${check.detail}`);
  }
  return lines.join('\n');
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const checks = evaluateBackupReadiness();
  console.log(formatReadinessReport(checks));
}
