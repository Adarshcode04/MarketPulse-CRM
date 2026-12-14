# MarketPulse CRM — Backup & Recovery Guide

> [!NOTE]
> This document defines the **planned backup and recovery architecture, procedures, and proposed targets** for MarketPulse CRM. It does **not** certify that automated backups are currently active or that a restore drill has been executed.

---

## 1. Current Backup Status

- **MongoDB Atlas Backup Configuration:** **NOT VERIFIED** — Authenticated Atlas dashboard access was not available during the Phase 19.1 audit.
- **Existing Backup Artifacts:** None found in the repository or local environment.
- **Automated Backup Schedule:** Not yet established.
- **Restore Verification:** No restore test has been performed yet.

---

## 2. Recommended Backup Architecture

### Option A: MongoDB Atlas Cloud Backup
- Uses Atlas-managed automated snapshots and dashboard-based restore workflows.
- Supports configurable retention schedules and, on eligible clusters, Point-in-Time Recovery (PITR) via continuous oplog snapshots.
- **Tier Distinction:** Automated Cloud Backups and PITR are paid-tier Atlas capabilities (dedicated clusters such as `M10+`). Free `M0` shared clusters do **not** include automated Atlas Cloud Backups or PITR.

### Option B: Logical Backup (Budget-Friendly Student Option)
- Uses the free **MongoDB Database Tools** (`mongodump` and `mongorestore`) to export compressed BSON archives (`--archive=... --gzip`).
- Archives are encrypted locally before off-site storage in private cloud storage (never inside Git).
- Works on all MongoDB tiers, including Atlas `M0` and local MongoDB.

---

## 3. Backup Creation Procedure (Manual Logical Backup)

> [!CAUTION]
> **Documentation Only:** Never run `mongodump` with hardcoded credentials in scripts or terminal history, and never store backup archives inside the Git repository.

1. Confirm `.gitignore` excludes `backups/`, `*.archive`, `*.archive.gz`, `*.gz`, `*.enc`, `*.gpg`, and `*.age`.
2. Export `MONGO_URI` in the current shell session only (never commit `.env` or print the URI):
   ```bash
   mongodump --uri="$MONGO_URI" --archive=marketpulse.archive.gz --gzip
   ```
3. Encrypt the compressed archive immediately before moving it to off-site storage.
4. Record the backup timestamp and pre-backup collection counts (without sensitive user data) in your maintenance log.

---

## 4. Encryption

- **Encrypt Before Off-Site Storage:** Plain `mongodump` archives contain user emails, password hashes, and CRM business records. Always encrypt archives before uploading to cloud storage using tools such as `age`, GPG (`gpg --symmetric --cipher-algo AES256`), or OpenSSL (`openssl enc -aes-256-cbc -pbkdf2`).
- **Secure Key Storage:** Store encryption passphrases or private keys in a password manager or dedicated secret store—**never** in the Git repository or alongside the backup archives.
- **Key Rotation:** Rotate encryption keys periodically (e.g., per semester or after any suspected exposure) and re-encrypt retained archives if needed.

---

## 5. Proposed Retention Policy

> [!IMPORTANT]
> The schedule below is a **proposed academic-project policy**, not an active automated configuration.

| Tier | Retention Period |
|---|---|
| Daily backups | `7 days` |
| Weekly backups | `4 weeks` |
| Monthly backups | `3 months` |

---

## 6. Safe Restore Procedure

> [!WARNING]
> Never restore directly over a live production database without first validating the archive in an isolated target database and obtaining explicit authorization.

1. **Identify the Correct Backup:** Select the target archive timestamp and verify its checksum/integrity.
2. **Decrypt & Verify Archive:** Decrypt locally in a protected temporary directory outside the Git repository.
3. **Prepare an Isolated Target Database:** Provision a separate local database or staging Atlas database (e.g., `marketpulse_restore_test`).
4. **Confirm Target Database Identity:** Double-check the target URI and database name before running any restore command.
5. **Restore Only After Explicit Authorization:**
   ```bash
   mongorestore --uri="$TARGET_MONGO_URI" --gzip --archive=marketpulse.archive.gz --nsInclude="marketpulse.*"
   ```
6. **Verify Collection Counts:** Compare document counts across all 9 collections against pre-backup records.
7. **Verify Record Integrity:** Spot-check sample documents, indexes, and foreign-key references (`ObjectId` links).
8. **Test Application Connectivity:** Point a local/staging backend instance to the restored database and verify `GET /api/health` returns HTTP `200` plus read-only UI/API checks.
9. **Document the Result:** Record recovery duration, verification counts, and any anomalies.

---

## 7. Nine-Collection Verification

Post-restore verification must inspect all 9 MarketPulse CRM collections:

1. `users`
2. `companies`
3. `contacts`
4. `leads`
5. `tasks`
6. `campaigns`
7. `campaign_accounts`
8. `activities`
9. `notifications`

Compare pre-backup counts with post-restore counts for every collection. **Why counts alone are insufficient:** equal document counts do not detect truncated/corrupted fields, missing indexes, broken `ObjectId` references (e.g., `Lead.company` pointing to a missing `Company`), or stale/wrong-point-in-time snapshots. Always perform referential integrity spot-checks and schema validation alongside count checks.

---

## 8. Rollback Strategy

- **Preserve the Original Database:** Never overwrite the active production database in-place during recovery.
- **Isolate Failed Restores:** Always restore into a separate staging/recovery database first (`marketpulse_restore_test`).
- **Explicit Cutover Approval:** Only switch application configuration (`MONGO_URI`) or perform controlled promotion after isolated verification passes and explicit maintainer approval is granted.
- **Fast Fallback:** If an issue appears after cutover, revert `MONGO_URI` to the preserved prior database state immediately.

---

## 9. Proposed RPO and RTO Targets

> [!NOTE]
> These are **proposed academic-project targets**, not measured or SLA-backed guarantees.

- **Proposed RPO (Recovery Point Objective):** `24 hours` (maximum acceptable data loss aligned with daily backups).
- **Proposed RTO (Recovery Time Objective):** `1–2 hours` (target time to decrypt, restore to an isolated target, verify all 9 collections, and confirm `/api/health` returns `200`).

---

## 10. Restore Testing Schedule

- **Cadence:** Conduct a **quarterly restore drill** in an isolated local or staging database.
- **Checklist per Drill:** Decrypt latest archive, run `mongorestore` into an isolated DB, verify all 9 collection counts and sample references, measure total recovery duration against the 1–2 hour RTO target, and record the outcome.
