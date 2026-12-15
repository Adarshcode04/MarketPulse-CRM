# MarketPulse CRM — Incident Response Guide

This guide outlines containment, investigation, recovery, and verification steps for common security and availability incidents.

---

## 1. Suspected Account Compromise

- **Containment:**
  1. Sign in as `Admin`, open **User Management** (`/users`), and set the affected user's status to `Inactive` (or update their password).
- **Investigation:**
  1. Inspect Render logs for unusual activity or elevated `4xx`/`5xx` bursts around the time of compromise.
  2. Review recent `activities`, `users`, and CRM record modifications created by the affected account.
- **Recovery & Verification:**
  1. Reset the user's password to a strong unique credential and re-enable the account only after verification.
  2. Confirm the old session/account cannot perform unauthorized actions once deactivated.

---

## 2. JWT Secret Exposure

- **Containment:**
  1. Generate a new cryptographically random `JWT_SECRET` (at least `32` characters, e.g., `openssl rand -hex 32`).
  2. Update `JWT_SECRET` in the Render service environment immediately (this invalidates all previously issued JWTs upon restart).
- **Investigation:**
  1. Search Git history or logs to identify where the secret was exposed and remove any exposed local/shared copies.
- **Recovery & Verification:**
  1. Verify Render restarts cleanly and `/api/health` returns HTTP `200`.
  2. Confirm previously issued JWTs are rejected with HTTP `401` and legitimate users can sign in again.

---

## 3. Database Credential Exposure

- **Containment:**
  1. Open MongoDB Atlas → **Database Access**, rotate the password for `marketpulse_user` (or create a replacement least-privilege user and revoke the compromised one).
  2. Update `MONGO_URI` in Render Environment Variables immediately.
- **Investigation:**
  1. Review MongoDB Atlas **Network Access** allowlist and Atlas metrics/logs for unexpected connections.
  2. Inspect critical collections (`users`, `companies`, `leads`) for unauthorized changes.
- **Recovery & Verification:**
  1. Confirm Render reconnects (`[INFO] MongoDB connected` in logs) and `/api/health` returns `database.status: "connected"`.

---

## 4. Unauthorized Access / Privilege Escalation Attempt

- **Containment:**
  1. Review `401`/`403` log entries in Render by `requestId` and route.
  2. If an account is abusing access, set its status to `Inactive` via Admin User Management.
- **Investigation:**
  1. Verify RBAC guards in `backend/middleware/authMiddleware.js` (`authorize(...)`) and `backend/controllers/authController.js` (`register`, `updateProfile`).
- **Recovery & Verification:**
  1. Add a regression test in `backend/tests/` reproducing the unauthorized request and confirm it returns `401` or `403`.

---

## 5. AI API Key Exposure (`GEMINI_API_KEY`)

- **Containment:**
  1. Revoke or delete the exposed key in Google AI Studio / Google Cloud Console immediately.
  2. Generate a new key and update `GEMINI_API_KEY` in Render Environment Variables (or remove it temporarily so the API safely uses `deterministic-fallback`).
- **Investigation:**
  1. Check Google AI Studio / Cloud quota usage for unexpected spikes.
- **Recovery & Verification:**
  1. Confirm AI endpoints (`/api/ai/sales-assistant`, `/api/ai/search`, `/api/ai/generate-campaign`) operate normally without exposing the new key in responses or logs.

---

## 6. Database Connection Failure

- **Containment & Investigation:**
  1. Check `GET /api/health` — HTTP `503` with `database.status: "disconnected"` confirms a DB outage.
  2. Inspect Render logs for `[ERROR]` messages from `MongoDB` (`bad auth`, `querySrv`, `MongooseServerSelectionError`, or TLS errors).
  3. Verify MongoDB Atlas cluster status (paused/maintenance) and ensure Render outbound IPs are permitted in Atlas **Network Access**.
- **Recovery & Verification:**
  1. Restore connectivity or restart the Render service.
  2. Confirm `MongoDB reconnected` or `MongoDB connected` appears in logs and `/api/health` returns HTTP `200`.

---

## 7. Production Application Outage

- **Containment & Investigation:**
  1. Check Netlify frontend availability (`https://marketpulse-crm.netlify.app`) and Render backend health (`https://marketpulse-crm-api.onrender.com/api/health`).
  2. Note that Render Free tier services sleep after inactivity and may take 30–60 seconds on cold start.
  3. Inspect recent Render deploy logs and runtime `[ERROR]` logs for startup failures (`validateEnv()`, port binding, or DB errors).
- **Recovery & Verification:**
  1. Roll back to the last known-good commit on `main` in Render/Netlify if a recent deploy introduced the failure.
  2. Verify `/api/health` returns `200`, CORS preflight passes for `https://marketpulse-crm.netlify.app`, and login + dashboard load cleanly.

---

## 8. SMTP Credential Exposure or Password Reset Abuse

- **Containment:**
  1. Revoke/rotate the SMTP password or app password immediately in your SMTP provider dashboard.
  2. Update `SMTP_PASS` in Render Environment Variables (or clear `SMTP_*` temporarily; `/api/auth/forgot-password` will safely return `503` without exposing credentials).
- **Investigation:**
  1. Inspect Render logs for `Failed to deliver password reset email` or bursts of `429` responses on `/api/auth/forgot-password` and `/api/auth/reset-password`.
- **Recovery & Verification:**
  1. Verify `passwordChangedAt` invalidates older JWT sessions after any forced password reset.
