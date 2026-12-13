# MarketPulse CRM — AI Agent & Engineering Guide (`agentic.md`)

## 1. Project Overview & Objectives

**MarketPulse CRM** is an AI-powered B2B Sales and Marketing Intelligence Platform (inspired by Demandbase) built on the MERN stack.

Core objectives:
- Deliver a polished, responsive React 18 + Tailwind CSS frontend with dual Light & Dark Mode for account intelligence, contacts, lead pipelines, visitor activity tracking, ABM campaigns, tasks, notifications, user management, and profile settings.
- Maintain a modular Node.js + Express + MongoDB (Mongoose) REST API with JWT authentication, multi-role RBAC, referential integrity, deterministic intent scoring, and Gemini AI workflows with deterministic fallback.
- Keep code readable, logically structured, and cleanly documented for academic evaluation and engineering review.

---

## 2. Technology Stack

| Layer | Package / Tool | Version | Notes |
|---|---|---|---|
| Frontend UI | `react`, `react-dom` | `^18.3.1` | Functional components + hooks (JavaScript, no TypeScript) |
| Bundler | `vite`, `@vitejs/plugin-react` | `^7.3.8` / `^4.3.4` | Rollup `manualChunks` (`react`, `charts`, `icons`) |
| Styling | `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.17` / `^8.5.3` / `^10.4.20` | `darkMode: 'class'`, `--mp-*` CSS variables, `Inter` & `JetBrains Mono` |
| Routing | `react-router-dom` | `^7.2.0` | `AppRoutes.jsx` + `ProtectedRoute.jsx` (`allowedRoles`) |
| Icons & Charts | `lucide-react`, `recharts` | `^0.475.0` / `^2.15.1` | Theme-aware tooltips, axes, grids & legends |
| Backend Server | `express`, `cors`, `dotenv` | `^4.21.2` / `^2.8.5` / `^16.4.7` | Native ES modules (`"type": "module"`) in `server/` |
| Auth & Security | `jsonwebtoken`, `bcryptjs` | `^9.0.2` / `^2.4.3` | Bearer JWT auth, password hashing, sliding-window rate limits |
| Database / ODM | `mongodb`, `mongoose` | `^8.10.1` (installed `8.24.13`) | 9 normalized schemas with `ObjectId` references & indexes |
| AI (Optional) | Google Gemini REST API | `gemini-2.5-flash` default | 12s timeout + structured deterministic fallback |
| Linting | `eslint`, `@eslint/js`, `react-hooks`, `react-refresh` | `^9.21.0` | Flat config covering both `src/` and `server/` |

---

## 3. Current Development Status

- **Completed Locally:**
  - Frontend foundation, dynamic `AuthContext`, API integration across all CRM modules, and premium enterprise redesign with dual Light & Dark Mode (`ThemeContext` + zero-FOUC inline script).
  - Express backend foundation, MongoDB connection lifecycle, 9 normalized Mongoose models, and centralized error/404 handling.
  - Authentication (`bcryptjs`, JWT), multi-role RBAC middleware + frontend route/control gating, and sliding-window rate limiting.
  - Full CRUD APIs & UI for Companies, Contacts, Leads, Tasks, Campaigns, Campaign Account Enrollment, Activities, Notifications, User Management (Admin-only), Profile & Change Password, and live Dashboard Summary aggregations.
  - Deterministic weighted intent scoring (`intentScoringService.js`) and 4 AI endpoints (`aiService.js` + `aiController.js`) with deterministic fallback.
  - Functional QA, RBAC verification, ESLint, backend syntax checks, model compilation checks, and Vite production build.
- **Not Yet Completed / Under Investigation:**
  - **Deployment:** Not yet deployed to public hosting (`vercel.json` and [docs/deployment.md](docs/deployment.md) are prepared).
  - **MongoDB Atlas:** Local MongoDB (`127.0.0.1:27017/marketpulse`) is currently active as the source of truth. Atlas connectivity is under investigation due to intermittent TLS `SSL alert number 80` failures on the current enterprise Wi-Fi network.
  - **Live Gemini API Key:** `GEMINI_API_KEY` is unconfigured in local `server/.env`; AI features run via deterministic fallback.

---

## 4. Actual Folder Structure

Excludes `node_modules/` and `dist/`:

```text
MarketPluse AI/
├── docs/
│   ├── architecture.md
│   ├── authentication.md
│   ├── database.md
│   └── deployment.md
├── server/
│   ├── config/              # db.js, env.js
│   ├── controllers/         # activity, ai, auth, campaign, company, contact,
│   │                        # dashboard, health, lead, notification, task, user
│   ├── middleware/          # authMiddleware.js, errorHandler.js, notFound.js, rateLimitMiddleware.js
│   ├── models/              # Activity, Campaign, CampaignAccount, Company, Contact,
│   │                        # Lead, Notification, Task, User, index.js
│   ├── routes/              # 12 Express routers + index.js
│   ├── scripts/             # verifyModels.js
│   ├── services/            # aiService.js, intentScoringService.js
│   ├── utils/               # ApiError.js, queryHelpers.js, token.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── src/
│   ├── assets/              # logo.svg
│   ├── components/          # common/, dashboard/, forms/, layout/, tables/
│   ├── context/             # AuthContext.jsx, authContextObject.js, ThemeContext.jsx, themeContextObject.js
│   ├── data/                # Shared enum/constant option lists
│   ├── hooks/               # useAuth.js, useDebounce.js, usePagination.js, useTheme.js
│   ├── layouts/             # AuthLayout.jsx, DashboardLayout.jsx
│   ├── pages/               # activities, auth, campaigns, companies, contacts, dashboard,
│   │                        # leads, notifications, profile, tasks, users, NotFoundPage
│   ├── routes/              # AppRoutes.jsx, ProtectedRoute.jsx
│   ├── services/            # apiClient.js + 11 domain API service modules
│   ├── utils/               # formatters.js, validators.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── README.md
├── agent.md
├── agentic.md
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

---

## 5. Coding Conventions & Architecture

- **Frontend (`src/`):** Plain JavaScript (ES2022) + React 18 automatic JSX runtime. Reuse `src/components/common/*`, `DataTable.jsx`, and `src/components/forms/*FormModal.jsx`. Keep React contexts in separate `.js` files from provider components (`authContextObject.js` + `AuthContext.jsx`, `themeContextObject.js` + `ThemeContext.jsx`) for Fast Refresh compatibility.
- **Theme System:** Use Tailwind `dark:` variants paired with CSS variables (`--mp-*`) from `src/index.css` so Light and Dark themes remain consistent across components and Recharts graphs. Read theme state via `useTheme()`.
- **Backend (`server/`):** Native ES modules (`import`/`export`), clear MVC layering (`routes` → `controllers` → `models`), `ApiError` for operational errors, `escapeRegex` for regex search queries, and centralized `notFound` + `errorHandler` middleware in `server/app.js`.
- **Schema Design:** Use `ObjectId` references (`ref`), schema-level enum/range validation, `timestamps: true`, indexes on common query paths, and referential-integrity delete checks (`409`) to prevent orphan records.

---

## 6. Existing Routes & Modules

- **Frontend (`src/routes/AppRoutes.jsx`):**
  - Default redirect: `/` → `/dashboard`
  - Public (`AuthLayout`): `/login`, `/register`
  - Protected (`ProtectedRoute` → `DashboardLayout`): `/dashboard`, `/companies`, `/companies/:id`, `/contacts`, `/leads`, `/activities`, `/campaigns`, `/campaigns/:id`, `/tasks`, `/notifications`, `/profile`, `*`
  - Admin-only (`ProtectedRoute allowedRoles={['Admin']}`): `/users`
- **Backend (`server/routes/index.js`):**
  - `/api/health`, `/api/auth`, `/api/companies`, `/api/contacts`, `/api/leads`, `/api/tasks`, `/api/campaigns`, `/api/activities`, `/api/notifications`, `/api/users`, `/api/dashboard`, `/api/ai`

---

## 7. Data Alignment & Role Rules

- Live frontend data flows through `src/services/*` into Express/MongoDB. `src/data/*.js` holds shared UI enum/option constants aligned with backend Mongoose schemas.
- **RBAC Enforcement (always keep UI and API aligned):**
  - `Admin`: full access including `/users` and `/api/users`.
  - `Sales Manager`: entity CRUD & delete, campaign management & enrollment; no `/users` access.
  - `Marketing Manager`: entity create/read/update, campaign management & enrollment; no entity delete or `/users`.
  - `Sales Representative`: entity create/read/update, read-only campaigns; no entity delete, campaign mutation, or `/users`.
- On explicit logout (`AuthContext`), clear token state and suppress `location.state.from` carryover so the next signed-in user lands on `/dashboard`.

---

## 8. Important Development Rules

1. **Never Expose Secrets:** Keep `.env` and `server/.env` gitignored; never print credentials, JWT secrets, or API keys; update `.env.example` / `server/.env.example` with placeholders only.
2. **Preserve Database Safety:** Never run destructive migrations, drop collections, delete existing user data, or allow `0.0.0.0/0` in MongoDB Atlas Network Access. Never disable TLS certificate validation.
3. **Preserve Existing Architecture:** Keep API contracts, RBAC guards, theme tokens, and deterministic AI fallbacks intact.
4. **Verify Before Reporting:** Run `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd --prefix server run verify:models`, and backend syntax checks after changes.
5. **Windows PowerShell Execution:** Use `npm.cmd` instead of `npm` when PowerShell blocks `.ps1` wrappers.

---

## 9. Roadmap / Next Steps

- Complete MongoDB Atlas TLS troubleshooting on a non-enterprise/stable network and plan a backed-up migration from local MongoDB.
- Configure a live `GEMINI_API_KEY` in deployment environments (keeping deterministic fallback active).
- Add real email delivery for password recovery and capture screenshots under `docs/screenshots/`.
- Deploy frontend (e.g., Vercel using `vercel.json`) and backend (e.g., Render) per [docs/deployment.md](docs/deployment.md).

---

## 10. Instructions for AI Agents Working on This Project

1. **Inspect First:** Read `package.json`, `server/package.json`, `src/routes/AppRoutes.jsx`, `server/models/index.js`, and target files before editing.
2. **Keep Documentation Synchronized:** Update `README.md`, `agent.md`, `agentic.md`, and `docs/*.md` whenever routes, schemas, RBAC rules, or environment variables change.
3. **Verify Honestly:** Never claim tests, builds, live API calls, or Atlas connections succeeded without executing and observing them after the final edit.
4. **Respect Git Boundaries:** Ensure commands run inside `C:\Users\Hp\OneDrive\Attachments\Desktop\MarketPluse AI` (`git rev-parse --show-toplevel`), never force-push, and never commit `.env` files.
