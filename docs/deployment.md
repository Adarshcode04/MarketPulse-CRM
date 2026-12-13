# MarketPulse CRM – Production Deployment Guide

## 1. Recommended Architecture (Budget-Friendly Student Stack)

| Layer | Provider | Tier & Est. Cost | Key Notes & Free-Tier Tradeoffs |
|---|---|---|---|
| **Frontend** | Vercel (or Netlify) | Hobby Free (\$0/mo) | Global HTTPS CDN; [`vercel.json`](../vercel.json) provides SPA rewrites and security headers. |
| **Backend** | Render Web Service | Free (\$0/mo) | Runs `server/server.js` (`npm start`). Free instances sleep after 15 min idle (~30–50s cold start) and use dynamic outbound IPs. |
| **Database** | MongoDB Atlas | M0 Shared Free (\$0/mo) | 512 MB managed storage, TLS-encrypted `mongodb+srv://` connections. |

> **Important Database Status:** Existing development data currently resides in local MongoDB (`127.0.0.1:27017/marketpulse`). Local Windows connectivity to `cluster0.qhq45lb.mongodb.net` currently fails TLS negotiation (`SSL alert number 80`), so **do not migrate or overwrite production data until Atlas connectivity is verified and approved**.

---

## 2. Prerequisites

- **Node.js** `>=18.0.0` (tested on Node.js `v24.18.0`) and **npm**
- Git repository scoped to the MarketPulse project root (avoid pushing parent user folders; confirm `.env` and `server/.env` remain ignored by [`.gitignore`](../.gitignore))
- Hosting accounts on **Vercel** (frontend), **Render** (backend), and **MongoDB Atlas** (database)
- **Optional:** Google Gemini API key (`GEMINI_API_KEY`) for AI features (deterministic fallback runs automatically when omitted)

---

## 3. Required Environment Variables

### Backend (`server/.env` / Hosting Env Vars)
See [`server/.env.example`](../server/.env.example) for variable names.

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | Set to `production` (hides stack traces, sanitizes `/api/health` DB host info, blocks placeholder `JWT_SECRET`) |
| `PORT` | Yes | Port to listen on (Render/PaaS injects automatically; default `5000`) |
| `CORS_ORIGIN` (or `CLIENT_URL`) | Yes | Exact deployed frontend origin(s), comma-separated without trailing slash (e.g. `https://marketpulse.vercel.app`) |
| `MONGO_URI` (or `MONGODB_URI`) | Yes | MongoDB Atlas connection string targeting the `marketpulse` database |
| `JWT_SECRET` | Yes | Long random secret (`32+` characters; never use the example placeholder in production) |
| `JWT_EXPIRES_IN` | Optional | JWT lifetime (default `7d`) |
| `BCRYPT_SALT_ROUNDS` | Optional | bcrypt cost factor (default `10`) |
| `GEMINI_API_KEY` | Optional | Server-only Google Gemini API key (deterministic fallback runs if omitted) |
| `GEMINI_MODEL` | Optional | Gemini model name (default `gemini-2.5-flash`) |

### Frontend (`.env` / Vercel Env Vars)
See [`.env.example`](../.env.example).

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | Deployed backend API URL ending in `/api` (e.g. `https://marketpulse-api.onrender.com/api`) |

> Never place `JWT_SECRET`, `MONGO_URI`, `MONGODB_URI`, or `GEMINI_API_KEY` in `VITE_*` variables or commit `.env` / `server/.env`.

---

## 4. Safe Local-to-Atlas Migration Plan (Requires Approval First)

1. **Resolve Atlas Network & TLS Access**: Ensure the active outbound IP (workstation for migration, plus backend host egress IPs for runtime) is allowlisted in Atlas Network Access and confirm `connectDB()` succeeds without `SSL alert number 80`. Do not disable TLS validation or blindly open `0.0.0.0/0` unless using dynamic PaaS egress IPs per security policy.
2. **Backup Local Data**: Export `mongodb://127.0.0.1:27017/marketpulse` via `mongodump --db=marketpulse --out=./backup-marketpulse`.
3. **Restore to Atlas**: Import into the Atlas cluster (`mongorestore --uri="<ATLAS_URI>" --nsInclude="marketpulse.*" ./backup-marketpulse/marketpulse`).
4. **Verify Record Counts**: Compare counts across all 9 collections (`users`, `companies`, `contacts`, `leads`, `tasks`, `campaigns`, `campaign_accounts`, `activities`, `notifications`).
5. **Rollback**: Keep local MongoDB and `./backup-marketpulse` intact until Atlas production reads/writes pass.

---

## 5. Build & Start Commands

### Backend (`server/`)
```bash
cd server
npm install
npm start
```

### Frontend (Repository Root)
```bash
npm install
npm run lint
npm run build
```
- `VITE_API_BASE_URL` must be configured **before** running `npm run build` so Vite bakes the production API URL into `dist/`.

---

## 6. Deployment Sequence

1. **Repository**: Push the MarketPulse project directory cleanly to a dedicated GitHub repository (verifying `.env` and `server/.env` are excluded).
2. **Backend (Render)**:
   - Create a **Web Service** pointing to the repository with Root Directory `server`.
   - Build Command: `npm install` | Start Command: `npm start`.
   - Add backend env vars (`NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, optional `GEMINI_API_KEY`).
   - Configure Health Check Path to `/api/health`.
3. **Frontend (Vercel)**:
   - Import the repository with Root Directory `.` (Framework Preset: `Vite`).
   - Build Command: `npm run build` | Output Directory: `dist`.
   - Add `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and deploy (`vercel.json` handles SPA rewrites and security headers).
4. **Update `CORS_ORIGIN`**: Set `CORS_ORIGIN` on Render to the exact deployed Vercel `https://...` URL (without trailing slash) and redeploy/restart backend.

---

## 7. Health-Check & Post-Deployment Verification

- [ ] `GET https://<backend-url>/api/health` returns HTTP `200` with `{ "success": true, "status": "ok", "database": { "status": "connected" } }` (and omits `database.host`/`name` in production).
- [ ] Login (`/login`), registration (`/register`), and logout succeed with HTTPS and valid CORS headers.
- [ ] Direct browser refreshes on `/dashboard`, `/companies`, `/campaigns/:id` serve `index.html` cleanly without `404`.
- [ ] Dashboard KPIs, CRUD, search/filters, Campaign enrollment, AI fallback/Gemini responses, and RBAC `403` restrictions behave as expected.

---

## 8. Common Deployment Errors & Solutions

- **CORS blocked**: Verify `CORS_ORIGIN` (or `CLIENT_URL`) matches the exact deployed frontend `https://` origin.
- **404 on page refresh**: Confirm [`vercel.json`](../vercel.json) rewrites are active (or configure equivalent fallback rewrite to `/index.html` on Netlify).
- **Frontend calls `localhost:5000`**: Set `VITE_API_BASE_URL` in Vercel env vars and trigger a fresh production build.
- **Atlas `SSL alert number 80` / connection failure**: Verify URL-encoded credentials in `MONGO_URI`, cluster status, and Atlas Network Access IP list for the host's outbound IPs.
