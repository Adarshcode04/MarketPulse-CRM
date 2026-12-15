# MarketPulse CRM – Production Deployment & QA Sign-Off Guide

## 1. Live Production Architecture

| Layer | Provider | Live URL / Target | Key Configuration & Notes |
|---|---|---|---|
| **Frontend** | Netlify | [https://marketpulse-crm.netlify.app](https://marketpulse-crm.netlify.app) | React 18 + Vite `7.3.8`; **Base directory: `frontend`**. [`frontend/netlify.toml`](../frontend/netlify.toml) sets `npm run build`, publish dir `dist`, `NODE_VERSION = "22"`, SPA `/* -> /index.html (200)`, and security headers. |
| **Backend** | Render Web Service | [https://marketpulse-crm-api.onrender.com](https://marketpulse-crm-api.onrender.com) | Node.js `>=20.0.0` + Express (**Root Directory: `backend`**, `npm install`, `npm start`, Health Check `/api/health`). Free tier sleeps after ~15 min idle (~30–50s cold start). |
| **Database** | MongoDB Atlas | `cluster0.qhq45lb.mongodb.net/marketpulse` | TLS-encrypted `mongodb+srv://` connections via Mongoose `9.13.4` (`mongodb` driver `7.9.1`). Render Singapore outbound CIDRs allowlisted in Atlas Network Access. |
| **AI (Optional)** | Google Gemini REST API | `generativelanguage.googleapis.com` | Server-only `x-goog-api-key` header auth (`gemini-2.5-flash` default, 12s timeout). Currently running in verified **`deterministic-fallback`** mode unless `GEMINI_API_KEY` is configured on Render. |

> **Latest Verified Backend Commit:** `7c60dde` (`0` npm audit vulnerabilities inside `server/`).

---

## 2. Prerequisites

- **Node.js** `^20.19.0 || >=22.12.0` (frontend) and `>=20.0.0` (backend)
- Git repository scoped to the MarketPulse project root (`.env` and `server/.env` excluded via [`.gitignore`](../.gitignore))
- Hosting accounts on **Netlify** (frontend), **Render** (backend), and **MongoDB Atlas** (database)
- **Optional:** Google Gemini API key (`GEMINI_API_KEY`) for live LLM responses (deterministic fallback runs automatically when omitted)

---

## 3. Required Environment Variables

### Backend (Render Web Service / `backend/.env`)
See [`backend/.env.example`](../backend/.env.example) for template names.

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | Yes | Set to `production` (hides stack traces, omits DB host/name from `/api/health`, enforces strict secret/CORS validation) |
| `PORT` | Yes | Port to listen on (injected automatically by Render; local default `5000`) |
| `CORS_ORIGIN` (or `CLIENT_URL`) | Yes | Exact deployed Netlify origin (`https://marketpulse-crm.netlify.app`, no trailing slash) |
| `MONGO_URI` (or `MONGODB_URI`) | Yes | MongoDB Atlas SRV URI explicitly targeting `/marketpulse?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Random secret (`>= 32` characters enforced in production by `server/config/env.js`) |
| `JWT_EXPIRES_IN` | Optional | JWT lifetime (default `7d`) |
| `BCRYPT_SALT_ROUNDS` | Optional | `bcryptjs` hashing cost factor (default `10`) |
| `GEMINI_API_KEY` | Optional | Server-only Google Gemini API key (never expose in `VITE_*`; deterministic fallback runs if omitted) |
| `GEMINI_MODEL` | Optional | Gemini model identifier (default `gemini-2.5-flash`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Backend-only SMTP settings for password reset emails |
| `PASSWORD_RESET_URL` | Optional | Deployed reset page URL (`https://marketpulse-crm.netlify.app/reset-password`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Optional | Backend-only Cloudinary settings for profile picture uploads |

### Frontend (Netlify Build Environment / `frontend/.env`)
See [`frontend/.env.example`](../frontend/.env.example).

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | Deployed backend API URL ending in `/api` (`https://marketpulse-crm-api.onrender.com/api`). Enforced during Netlify builds by [`frontend/vite.config.js`](../frontend/vite.config.js) to prevent accidental `localhost` deploys. |

> Never place `JWT_SECRET`, `MONGO_URI`, `MONGODB_URI`, or `GEMINI_API_KEY` in `VITE_*` variables or commit `frontend/.env` / `backend/.env`.

---

## 4. Build, Start & Bootstrap Commands

### Backend (`backend/`)
```bash
cd backend
npm install
npm start
```

### One-Time Admin Bootstrap (Fresh Production DB Only)
[`backend/scripts/seedAdmin.js`](../backend/scripts/seedAdmin.js) (`npm run seed:admin`) creates the initial `Admin` user via `User.create()` without modifying existing users or weakening `/api/auth/register`:
- Requires `MONGO_URI` (`/marketpulse`), `ADMIN_NAME` (`2–100` chars), `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (`>= 12` chars; supports hidden interactive TTY input).
- Refuses execution (`exit code 1`) if any `Admin` account or matching email already exists.
- Never wire `seed:admin` into Render's `start` or `build` commands, and remove temporary `ADMIN_*` variables after execution.

### Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run lint
npm run build
```

---

## 5. Safe Local-to-Atlas Migration Plan (Optional — Requires Explicit Approval)

1. **Verify Atlas Network & TLS Access:** Confirm `connectDB()` succeeds over TLS without weakening certificate validation.
2. **Backup Local Data:** `mongodump --db=marketpulse --out=./backup-marketpulse`
3. **Restore to Atlas:** `mongorestore --uri="<ATLAS_URI>" --nsInclude="marketpulse.*" ./backup-marketpulse/marketpulse`
4. **Verify Record Counts:** Compare all 9 collections (`users`, `companies`, `contacts`, `leads`, `tasks`, `campaigns`, `campaign_accounts`, `activities`, `notifications`).

---

## 6. Verified Production QA & Security Status (Phases 13–14)

---

## 7. Profile Picture & Cloudinary Integration

- **Backend Endpoints:** `PUT /api/auth/me/avatar` and `DELETE /api/auth/me/avatar` (aliases `/api/auth/profile/avatar`), protected by JWT `authenticate()` and scoped strictly to `req.user._id`.
- **File Restrictions:** Allows `image/jpeg`, `image/png`, and `image/webp` up to `2 MB`, verified by both declared MIME type and binary magic bytes in [`backend/services/cloudinaryService.js`](../backend/services/cloudinaryService.js).
- **Security Controls:** Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER=marketpulse/avatars`) remain backend-only; only `avatarUrl` and `avatarPublicId` (`select: false`) are stored in MongoDB, and replaced/removed images are cleaned up via Cloudinary's signed destroy API.
- **Troubleshooting:**
  - `503 Service Unavailable`: `CLOUDINARY_*` environment variables are missing on Render.
  - `400 Bad Request`: Unsupported MIME type, spoofed file signature, or empty payload.
  - `413 Payload Too Large`: Uploaded file exceeds `2 MB`.

- **Infrastructure & Health (`PASS`):**
  - `GET https://marketpulse-crm.netlify.app/` and SPA routes (`/dashboard`, `/campaigns`) return HTTP `200`.
  - `GET https://marketpulse-crm-api.onrender.com/api/health` returns HTTP `200` (`status: "ok"`, `environment: "production"`, `database.status: "connected"`).
- **Security Perimeter (`PASS`):**
  - HTTPS active on Netlify and Render; security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) and `x-powered-by: null` verified live.
  - CORS strictly allows `https://marketpulse-crm.netlify.app` (`204`, `Access-Control-Allow-Credentials: true`) and blocks unauthorized origins (`ACAO: null`).
  - Unauthenticated requests (`/api/users`, `/api/auth/me`, `/api/ai/search`) and invalid Bearer JWTs return `401` with `hasStack: false`.
  - `server/` `npm audit` confirmed `0` vulnerabilities (`mongoose@9.13.4`, `mongodb@7.9.1`).
- **Authenticated E2E Smoke Test (`PASS` as `Sales Manager`):**
  - Verified JWT reload persistence on `/dashboard`, `Sales Manager` RBAC (`/users` hidden & redirected to `/dashboard`), all 8 CRM modules, disposable Company CRUD, disposable Campaign CRUD + Account Enrollment & Removal (all disposable test data deleted cleanly afterward), Desktop (`1440×900`) & Mobile (`375×812`) layouts, Logout redirect, and `0` console/same-origin network errors.
- **AI Provider Status (`Deterministic Fallback Verified / Live Gemini Unverified`):**
  - All 4 AI workflows (Navbar AI Search, AI Sales Assistant, AI Account Summary, AI Campaign Generator) succeeded in UI testing; AI Account Summary displayed `Generated via deterministic-fallback`.
- **Remaining Limitations (`BLOCKED` / Manual Verification Pending):**
  1. Direct MongoDB Atlas collection counts and `{ "role": "Admin" }` count in `marketpulse` require manual verification in **Atlas → Browse Collections**.
  2. Live `Admin` (`/users` UI) and `Sales Representative` RBAC roles have not yet been exercised in production.
  3. Live Google Gemini generation has not been exercised end-to-end (`GEMINI_API_KEY` not configured on Render).

**Final Deployment Verdict:** **`PRODUCTION READY WITH LIMITATIONS`**

---

## 7. Manual Steps to Enable Live Gemini & Complete Remaining Checks

1. **Verify Atlas Collections & Admin Count:** Open **MongoDB Atlas → `Cluster0` → Browse Collections → `marketpulse`** and filter `users` with `{ "role": "Admin" }`.
2. **Optional — Enable Live Gemini AI:** In **Render Dashboard → `marketpulse-crm-api` → Environment**, add `GEMINI_API_KEY` (and optional `GEMINI_MODEL=gemini-2.5-flash`), redeploy, then run AI Account Summary to confirm `source` switches from `deterministic-fallback` to `gemini-2.5-flash`.
3. **Verify Admin & Sales Rep RBAC:** Sign in on `https://marketpulse-crm.netlify.app/login` with an `Admin` account (confirm `/users` loads) and a `Sales Representative` account (confirm delete/campaign-write controls are restricted).
