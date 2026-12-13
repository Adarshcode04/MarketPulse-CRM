# MarketPulse Development Record (`agent.md`)

## Project Overview

MarketPulse is a B2B Sales and Marketing Intelligence Platform inspired by Demandbase, built incrementally on the MERN stack.

## Current Development Phase

- **Active Phase:** Phase 4.4 – Notifications, User Management & Dashboard Summary APIs (Complete)
- **Status:** Implemented `notificationController.js`, `notificationRoutes.js`, `userController.js`, `userRoutes.js`, `dashboardController.js`, and `dashboardRoutes.js`. Verified all Phase 4.4 endpoints, ownership checks, Admin RBAC, live MongoDB dashboard aggregations, Phase 3 & 4.1–4.3 regressions, and ESLint (`0` errors, `0` warnings).
- **Next Milestone:** Phase 5 (Frontend API integration, live tracking/intelligence, and deployment) — pending user approval.

## Technology Stack

- **Frontend:** React `^18.3.1`, Vite `^7.3.8`, Tailwind CSS `^3.4.17`, React Router DOM `^7.2.0`, Lucide React `^0.475.0`, Recharts `^2.15.1`
- **Backend:** Node.js (`v24.18.0`), Express.js `^4.21.2`, Mongoose `^8.10.1`, `dotenv` `^16.4.7`, `cors` `^2.8.5`
- **Quality:** ESLint `^9.21.0` (configured for both `src/` browser code and `server/` Node.js code)

## Current Folder Structure

```text
MarketPluse AI/
├── docs/
│   ├── architecture.md
│   └── database.md
├── server/
│   ├── config/              # db.js, env.js
│   ├── controllers/         # healthController.js
│   ├── middleware/          # errorHandler.js, notFound.js
│   ├── models/              # User, Company, Contact, Lead, Activity, Campaign, CampaignAccount, Task, Notification, index.js
│   ├── routes/              # healthRoutes.js, index.js
│   ├── scripts/             # verifyModels.js
│   ├── utils/               # ApiError.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── src/
│   ├── assets/              # logo.svg
│   ├── components/          # common/, dashboard/, forms/, layout/, tables/
│   ├── context/             # AuthContext.jsx, authContextObject.js
│   ├── data/                # Static Phase 1 datasets
│   ├── hooks/               # useAuth, useDebounce, usePagination
│   ├── layouts/             # AuthLayout, DashboardLayout
│   ├── pages/               # 14 module pages + NotFoundPage
│   ├── routes/              # AppRoutes.jsx, ProtectedRoute.jsx
│   ├── utils/               # formatters.js, validators.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── README.md
├── agent.md
└── agentic.md
```

## Architecture Decisions

1. **Separate `server/` Workspace:** Backend dependencies (`express`, `mongoose`, `cors`, `dotenv`) live in `server/package.json` so frontend and backend dependencies stay cleanly isolated.
2. **Environment Safety:** `server/config/env.js` loads `server/.env` via `dotenv` and validates `MONGO_URI` at startup; `server/.env` is excluded via `.gitignore`, while `server/.env.example` documents local and Atlas formats.
3. **Normalized 9-Collection MongoDB Schema:** Replaced Phase 1 duplicated string names (`companyName`, `contactName`, `assignedRep` string) with normalized Mongoose `ObjectId` references (`company`, `contact`, `assignedRep`) and created `CampaignAccount` (`campaign_accounts`) as a many-to-many join collection between `Campaign` and `Company`.
4. **Centralized Error Handling:** `ApiError`, `notFound`, and `errorHandler` normalize Mongoose `CastError`, `ValidationError`, duplicate key (`11000`), and JSON parse errors into consistent `{ success: false, message }` responses.
5. **Frontend Session Architecture:** `AuthContext` + `ProtectedRoute` handles Phase 1 simulated login/register/profile updates ready for Phase 3 JWT integration.

## Completed Features

- **Phase 1:** Full React UI across 14 pages + `NotFoundPage`, dynamic mock authentication (`AuthContext`, `ProtectedRoute`), responsive `Sidebar` & `Navbar`, Recharts analytics, pagination, modals, and confirmation dialogs.
- **Phase 2:** Express app setup, `db.js` MongoDB connection, all 9 Mongoose models (`User`, `Company`, `Contact`, `Lead`, `Activity`, `Campaign`, `CampaignAccount`, `Task`, `Notification`), `/api/health` endpoint, error/404 middleware, and [docs/database.md](docs/database.md) with Mermaid ER diagram.

## Pending Features (Phase 3+)

- Authentication endpoints (`/api/auth/register`, `/api/auth/login`), bcrypt password hashing, JWT issuance, and RBAC middleware.
- REST CRUD APIs for Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, Notifications, and Users.
- Frontend API integration (`src/services/`) replacing static `src/data/*.js`.
- Live visitor tracking and AI intent scoring pipeline.

## Known Issues & Environment Notes

- On Windows PowerShell where script execution policy blocks `.ps1` scripts, run `npm.cmd` instead of `npm`.
- Inside the sandboxed terminal, host MongoDB (`127.0.0.1:27017`) is unreachable due to network isolation; running `node server/server.js` outside the sandbox connects to local MongoDB `8.2` cleanly.
