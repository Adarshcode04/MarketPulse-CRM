# MarketPulse CRM — Engineering & AI Agent Guide (`AGENTS.md`)

## 1. Project Overview

**MarketPulse CRM** is an AI-powered B2B Sales and Marketing Intelligence Platform (inspired by Demandbase) built on the MERN stack.

- **Frontend:** [https://marketpulse-crm.netlify.app](https://marketpulse-crm.netlify.app) (`frontend/`, React 18 + Vite 7 + Tailwind CSS 3)
- **Backend:** [https://marketpulse-crm-api.onrender.com](https://marketpulse-crm-api.onrender.com) (`backend/`, Node.js `>=20` + Express 4 + Mongoose 9)
- **Database:** MongoDB Atlas (`cluster0.qhq45lb.mongodb.net/marketpulse`) / Local MongoDB (`127.0.0.1:27017/marketpulse`)
- **AI (Optional):** Google Gemini REST API (`x-goog-api-key`, `gemini-2.5-flash` default) with deterministic fallback

---

## 2. Repository Structure

```text
MarketPulse-CRM/
├── .agents/                    # Project agent workflows
│   └── workflows/
│       ├── deploy-check.md
│       └── local-dev.md
├── frontend/                   # React + Vite + Tailwind CSS application (Netlify base dir)
│   ├── src/
│   │   ├── assets/             # logo.svg
│   │   ├── components/         # common/, dashboard/, forms/, layout/, tables/
│   │   ├── context/            # AuthContext, ThemeContext
│   │   ├── data/               # Shared enum/constant lists
│   │   ├── hooks/              # useAuth, useDebounce, usePagination, useTheme
│   │   ├── layouts/            # AuthLayout, DashboardLayout
│   │   ├── pages/              # 14 module pages + NotFoundPage
│   │   ├── routes/             # AppRoutes, ProtectedRoute
│   │   ├── services/           # apiClient.js + 11 domain API modules
│   │   └── utils/              # formatters.js, validators.js
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── netlify.toml
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── backend/                    # Node.js + Express + Mongoose API (Render root dir)
│   ├── config/                 # db.js, env.js
│   ├── controllers/            # 12 Express controllers
│   ├── middleware/             # authMiddleware, errorHandler, notFound, rateLimitMiddleware
│   ├── models/                 # 9 Mongoose schemas + index.js
│   ├── routes/                 # 12 Express routers + index.js
│   ├── scripts/                # verifyModels.js, seedAdmin.js
│   ├── services/               # aiService.js, intentScoringService.js
│   ├── utils/                  # ApiError.js, queryHelpers.js, token.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── docs/                       # Architecture, Auth, DB, Deployment, History & Screenshots
│   ├── screenshots/            # 12 Light/Dark UI screenshots
│   ├── architecture.md
│   ├── authentication.md
│   ├── database.md
│   ├── deployment.md
│   └── development-record.md
├── .gitignore
├── AGENTS.md
└── README.md
```

---

## 3. Coding Conventions & Architecture Rules

- **ES Modules Everywhere:** Both `frontend/` and `backend/` use `"type": "module"`.
- **RBAC Consistency:** Four roles (`Admin`, `Sales Manager`, `Marketing Manager`, `Sales Representative`) enforced on both backend (`authorize(...)`) and frontend (`<ProtectedRoute allowedRoles={...} />`). Never weaken Admin self-registration block (`403`) or `PUT /api/auth/me` tamper guards.
- **Referential Integrity:** Delete handlers return `409 Conflict` when dependent records exist; never introduce unintended cascading deletes.
- **Zero Secrets in Repo:** Never commit `frontend/.env`, `backend/.env`, passwords, JWT secrets, or `GEMINI_API_KEY`.
- **AI Safety:** Always preserve deterministic fallback responses (`source: "deterministic-fallback"`) and rate limiting (`20` req / `60s`) in `backend/controllers/aiController.js`.

---

## 4. Essential Commands

```powershell
# Frontend
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run dev

# Backend
npm.cmd --prefix backend run dev
npm.cmd --prefix backend run verify:models
npm.cmd --prefix backend audit
```
