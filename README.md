# MarketPulse CRM

**MarketPulse CRM** is an AI-powered B2B Sales and Marketing Intelligence Platform (inspired by Demandbase) built on the MERN stack. It unifies account intelligence, stakeholder management, website visitor telemetry, deterministic buying intent scoring, lead pipeline execution, account-based marketing (ABM) campaigns, follow-up tasks, and role-based access control inside a responsive Light/Dark Mode SaaS interface.

> **Current Status:** Complete local full-stack implementation tested against **local MongoDB** (`127.0.0.1:27017/marketpulse`). **Not yet deployed.** MongoDB Atlas connectivity (`SSL alert number 80` intermittent TLS handshake failure on the current network) is still under investigation, so local MongoDB remains the active source of truth.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [AI-Powered Capabilities](#5-ai-powered-capabilities)
6. [Technology Stack](#6-technology-stack)
7. [Architecture](#7-architecture)
8. [Authentication & JWT](#8-authentication--jwt)
9. [Role-Based Access Control (RBAC)](#9-role-based-access-control-rbac)
10. [API Feature Overview](#10-api-feature-overview)
11. [Light & Dark Mode](#11-light--dark-mode)
12. [Responsive Design](#12-responsive-design)
13. [Project Folder Structure](#13-project-folder-structure)
14. [Installation Requirements](#14-installation-requirements)
15. [Local Setup Instructions](#15-local-setup-instructions)
16. [Environment Variable Setup](#16-environment-variable-setup)
17. [Startup, Build & Lint Commands](#17-startup-build--lint-commands)
18. [AI Integration & Deterministic Fallback](#18-ai-integration--deterministic-fallback)
19. [Security Considerations](#19-security-considerations)
20. [Current Project Status](#20-current-project-status)
21. [Known Limitations](#21-known-limitations)
22. [Future Improvements](#22-future-improvements)
23. [Screenshots](#23-screenshots)
24. [Author Information](#24-author-information)

---

## 1. Project Overview

MarketPulse CRM enables B2B revenue teams—Admins, Sales Managers, Marketing Managers, and Sales Representatives—to track target companies, link decision-maker contacts, capture visitor engagement signals, prioritize sales opportunities across a 7-stage pipeline, enroll target accounts into ABM campaigns, and leverage AI-assisted summaries, search, recommendations, and campaign drafting.

## 2. Problem Statement

Early-stage and growing B2B teams often spread account profiles, contacts, website visitor intent signals, outbound campaigns, and follow-up tasks across disconnected tools. Without a centralized platform linking engagement signals to accounts, leads, and campaigns, teams struggle to prioritize high-intent buyers and enforce clean role-based workflows.

## 3. Project Objectives

- Build a cohesive, maintainable full-stack B2B CRM using React, Vite, Tailwind CSS, Node.js, Express, and MongoDB/Mongoose.
- Implement secure JWT authentication, `bcryptjs` password hashing, and multi-role RBAC across both UI and REST API layers.
- Provide deterministic buying intent scoring and optional Google Gemini AI workflows with reliable offline/error fallbacks.
- Deliver a responsive SaaS interface supporting both Light and Dark Mode with zero-flash theme persistence.
- Maintain clear architecture, validation, referential integrity, and documentation suitable for academic evaluation and engineering portfolios.

## 4. Key Features

- **Executive Analytics Dashboard:** Live MongoDB KPI cards (`Total Companies`, `Total Contacts`, `Active Leads`, `Active Campaigns`), Recharts visualizations (`Lead Generation Trend`, `Leads by Status`, `Companies by Industry`, `Campaign Performance`, `High-Intent Companies`, `Sales Representative Performance`), operational feeds, and graceful empty/loading/error states.
- **Companies & Account Profiles:** Full CRUD, search, industry/location/size/status filters, sorting, pagination, linked Contacts/Leads/Activities/Tasks panels, and intent score recalculation (`POST /api/companies/:id/recalculate-intent`).
- **Contacts Directory:** Full CRUD linked to companies with department/company filters, search, and detail view modal.
- **Leads Pipeline:** 7-stage pipeline (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), stage quick-filter pills, priority/source filters, linked Company & Contact records, and detail modal.
- **Visitor Activities:** Live visitor event tracking (`Pricing View`, `Demo Request`, `Page Visit`, `Whitepaper Download`, `Webinar Attendance`, `Email Click`) with both **Table** and **Timeline** views plus type/impact filters.
- **Campaigns & Account Enrollment:** Full Campaign CRUD with date validation and a dedicated Campaign Details page supporting multi-select company enrollment, duplicate prevention (`409`), removal confirmation, and target count synchronization.
- **Follow-up Tasks:** Full CRUD with priority/status filters and inline status updates (`PATCH /api/tasks/:id/status`).
- **Notifications:** Owner-scoped notifications with All/Unread/Read tabs, type filtering, unread badge counts in Navbar/Sidebar, mark-read, mark-all-read, and delete actions.
- **Admin User Management:** Paginated user directory with search, role/status filters, user creation/editing, self-demotion/self-deletion protection, and referential-integrity delete checks.
- **Profile & Password Management:** Dynamic signed-in user identity across Sidebar, Navbar, Dashboard greeting, and `/profile`, plus profile updates and authenticated password changes (`PUT /api/users/change-password`).

## 5. AI-Powered Capabilities

| Feature | Endpoint | UI Location |
|---|---|---|
| **AI Account Summary** | `POST /api/ai/account-summary/:companyId` | Company Details page |
| **AI Sales Assistant** | `POST /api/ai/sales-assistant` | Leads page modal |
| **Natural Language Global Search (`⌘K` / `Ctrl+K`)** | `POST /api/ai/search` | Top Navbar search bar |
| **AI Campaign Generator** | `POST /api/ai/generate-campaign` | Campaigns page modal |

All AI endpoints are JWT-authenticated, input-validated, rate-limited (`20` requests per `60s` per user), and backed by deterministic fallback responses.

## 6. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 7, Tailwind CSS 3, React Router DOM 7, Recharts 2, Lucide React |
| **Backend** | Node.js (ES Modules), Express 4, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv` |
| **Database** | MongoDB & Mongoose 8 (9 normalized collections) |
| **AI (Optional)** | Google Gemini REST API (`gemini-2.5-flash` default) with deterministic fallback |
| **Code Quality** | ESLint 9 (flat config covering both `src/` and `server/`) |

## 7. Architecture

### Frontend Architecture (`src/`)
- **Routing & Guards:** `AppRoutes.jsx` organizes public routes (`AuthLayout`) and authenticated routes (`ProtectedRoute` → `DashboardLayout`). Admin-only `/users` is explicitly protected with `allowedRoles={['Admin']}`.
- **State & Context:** `ThemeContext` manages Light/Dark mode (`marketpulse_theme`); `AuthContext` manages JWT session restoration, login/registration, profile updates, and clean explicit logout state.
- **API Layer:** `src/services/apiClient.js` centralizes base URL configuration, Bearer token headers, JSON parsing, error normalization, and `401` session expiration handling; 11 domain service modules wrap all CRM and AI endpoints.
- **Reusable Components:** Shared UI primitives (`src/components/common/`), `DataTable.jsx`, 6 `*FormModal.jsx` dialogs, `DashboardCharts.jsx`, `StatCard.jsx`, `IntentScoreBadge.jsx`, `Sidebar.jsx`, and `Navbar.jsx`.

### Backend Architecture (`server/`)
- **MVC Layering:** `routes/` → `controllers/` → `models/` (+ `services/` for Gemini AI calls and deterministic intent scoring).
- **Middleware:** `authenticate` (Bearer JWT verification), `authorize(...roles)` (RBAC), `createRateLimiter` (sliding-window memory limiter for auth & AI routes), `notFound`, and centralized `errorHandler` using `ApiError`.
- **Configuration:** `server/config/env.js` loads and validates `server/.env` variables; `server/config/db.js` handles Mongoose connection lifecycle and status reporting.

### Database Architecture (MongoDB / Mongoose)
9 normalized collections using `ObjectId` references, schema-level enum/range validation, timestamps, and query indexes:
- `users` (`User`)
- `companies` (`Company`)
- `contacts` (`Contact`)
- `leads` (`Lead`)
- `activities` (`Activity`)
- `campaigns` (`Campaign`)
- `campaign_accounts` (`CampaignAccount` — join collection preventing duplicate enrollments)
- `tasks` (`Task`)
- `notifications` (`Notification`)

Delete operations enforce referential integrity (`409 Conflict` when dependent records exist) to prevent orphaned references or unintended cascading deletions. See [docs/database.md](docs/database.md) for full schema details.

## 8. Authentication & JWT

- **Password Hashing:** `bcryptjs` hashes passwords inside a Mongoose `pre('save')` hook (`BCRYPT_SALT_ROUNDS`, default `10`). The `password` field uses `select: false` and is stripped from API responses via `sanitizeUser`.
- **JWT Issuance & Verification:** `POST /api/auth/register` and `POST /api/auth/login` return signed JWTs (`JWT_SECRET`, `JWT_EXPIRES_IN`). Protected routes require `Authorization: Bearer <token>`.
- **Tamper & Self-Registration Protection:** Self-registration as `Admin` is blocked (`403`). `PUT /api/auth/me` blocks `role`, `status`, and `password` changes (`403`). Password changes go strictly through `PUT /api/users/change-password`.
- See [docs/authentication.md](docs/authentication.md) for details.

## 9. Role-Based Access Control (RBAC)

### Available Roles & Permissions

| Capability | Admin | Sales Manager | Marketing Manager | Sales Representative |
|---|:---:|:---:|:---:|:---:|
| Read Dashboard, Companies, Contacts, Leads, Tasks, Campaigns, Activities | Yes | Yes | Yes | Yes |
| Create / Edit Companies, Contacts, Leads, Tasks, Activities | Yes | Yes | Yes | Yes |
| Delete Companies, Contacts, Leads, Tasks | Yes | Yes | No (`403`) | No (`403`) |
| Create / Edit / Delete Campaigns & Enroll / Remove Accounts | Yes | Yes | Yes | No (`403`) |
| View / Create / Edit / Delete Users (`/users`, `/api/users`) | Yes | No (`403`) | No (`403`) | No (`403`) |
| Manage Own Notifications, Profile & Change Password | Yes | Yes | Yes | Yes |

Both backend middleware (`authorize(...)`) and frontend UI controls/routes enforce these permissions.

## 10. API Feature Overview

All endpoints are mounted under `/api`:

| Route Group | Auth | Highlights |
|---|---|---|
| `/api/health` | Public | Service status, uptime, and database connectivity |
| `/api/auth` | Public / JWT | `POST /register`, `POST /login`, `GET/PUT /me` (`/profile`), `GET /admin-check` |
| `/api/companies` | JWT | CRUD, filtering/sorting/pagination, `POST /:id/recalculate-intent` |
| `/api/contacts` | JWT | CRUD with company reference validation & delete guards |
| `/api/leads` | JWT | CRUD with company/contact/rep/campaign validation |
| `/api/tasks` | JWT | CRUD + `PATCH /:id/status` |
| `/api/campaigns` | JWT | CRUD + `POST/DELETE /:id/accounts` enrollment endpoints |
| `/api/activities` | JWT | `GET` filtered stream + `POST` activity event |
| `/api/notifications` | JWT | Owner-scoped `GET`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id` |
| `/api/users` | JWT / Admin | `PUT /change-password` (self) + Admin-only User CRUD |
| `/api/dashboard` | JWT | `GET /summary` live MongoDB KPIs, chart aggregations & feeds |
| `/api/ai` | JWT + Rate Limit | Account summary, sales assistant, natural language search, campaign draft |

## 11. Light & Dark Mode

- Enabled via Tailwind `darkMode: 'class'` plus CSS custom properties (`--mp-*`) in [src/index.css](src/index.css).
- Inline `<head>` script in [index.html](index.html) reads `localStorage.getItem('marketpulse_theme')` with OS `prefers-color-scheme` fallback before first paint to prevent flash of unstyled content (FOUC).
- Accessible Sun/Moon `<ThemeToggle />` in both `Navbar` and `AuthLayout` switches themes live across cards, tables, modals, forms, badges, dropdowns, and Recharts visualizations.

## 12. Responsive Design

Tested across four viewports:
- **Desktop (`1440×900`):** Full 240px sticky collapsible sidebar (`240px` ↔ `72px`) and multi-column KPI/chart grids.
- **Laptop (`1024×768`):** Adapted grid spacing with zero document overflow.
- **Tablet (`768×1024`):** Slide-over navigation drawer with backdrop click, `Escape` support, and automatic close when resizing to desktop (`>= 1024px`).
- **Mobile (`375×812`):** Compact header with quick-search drawer, stacked filter bars, and horizontally contained data tables inside card wrappers.

## 13. Project Folder Structure

```text
MarketPluse AI/
├── docs/
│   ├── architecture.md
│   ├── authentication.md
│   ├── database.md
│   └── deployment.md
├── server/
│   ├── config/             # db.js, env.js
│   ├── controllers/        # 12 Express controllers
│   ├── middleware/         # authMiddleware.js, errorHandler.js, notFound.js, rateLimitMiddleware.js
│   ├── models/             # 9 Mongoose schemas + index.js
│   ├── routes/             # 12 Express routers + index.js
│   ├── scripts/            # verifyModels.js
│   ├── services/           # aiService.js, intentScoringService.js
│   ├── utils/              # ApiError.js, queryHelpers.js, token.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── src/
│   ├── assets/             # logo.svg
│   ├── components/
│   │   ├── common/         # Badge, Button, Card, ConfirmDialog, Dropdown, EmptyState,
│   │   │                   # Input, LoadingSpinner, Modal, PageHeader, Pagination,
│   │   │                   # SearchBar, Select, Skeleton, ThemeToggle
│   │   ├── dashboard/      # DashboardCharts, IntentScoreBadge, StatCard
│   │   ├── forms/          # CampaignFormModal, CompanyFormModal, ContactFormModal,
│   │   │                   # LeadFormModal, TaskFormModal, UserFormModal
│   │   ├── layout/         # Navbar, Sidebar
│   │   └── tables/         # DataTable
│   ├── context/            # AuthContext, authContextObject, ThemeContext, themeContextObject
│   ├── data/               # Shared enum/constant option lists
│   ├── hooks/              # useAuth, useDebounce, usePagination, useTheme
│   ├── layouts/            # AuthLayout, DashboardLayout
│   ├── pages/              # NotFoundPage + activities, auth, campaigns, companies,
│   │                       # contacts, dashboard, leads, notifications, profile, tasks, users
│   ├── routes/             # AppRoutes, ProtectedRoute
│   ├── services/           # apiClient.js + 11 domain API modules
│   ├── utils/              # formatters.js, validators.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── agent.md
├── agentic.md
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── README.md
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

## 14. Installation Requirements

- **Node.js:** `>= 18.0.0`
- **npm:** bundled with Node.js
- **Database:** Local MongoDB (`mongodb://127.0.0.1:27017/marketpulse`)

## 15. Local Setup Instructions

```bash
# 1. Clone the repository
git clone https://github.com/Adarshcode04/MarketPulse-CRM.git
cd MarketPulse-CRM

# 2. Install frontend dependencies
npm install

# 3. Install backend dependencies
npm --prefix server install
```

## 16. Environment Variable Setup

Create local environment files from the safe example templates (**never commit `.env` or `server/.env`**):

```powershell
Copy-Item .env.example .env
Copy-Item server\.env.example server\.env
```

### Frontend (`.env`)
| Variable | Example / Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Express backend API URL |

### Backend (`server/.env`)
| Variable | Example / Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Runtime environment (`development` / `production`) |
| `PORT` | `5000` | Express HTTP port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s) (comma-separated supported) |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/marketpulse` | MongoDB connection string (local active) |
| `JWT_SECRET` | `replace_with_a_long_random_secret_key` | Secret for signing JWT tokens (change for real use) |
| `JWT_EXPIRES_IN` | `7d` | Token validity window |
| `BCRYPT_SALT_ROUNDS` | `10` | `bcryptjs` hashing rounds |
| `GEMINI_API_KEY` | *(optional)* | Google Gemini API key; leave blank to use deterministic fallback |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model identifier |

## 17. Startup, Build & Lint Commands

```bash
# Start backend API (http://localhost:5000/api/health)
npm --prefix server run dev

# Start frontend dev server (http://localhost:5173)
npm run dev

# Build production frontend bundle (dist/)
npm run build

# Preview production frontend build (http://localhost:4173)
npm run preview -- --host 0.0.0.0 --port 4173

# Lint frontend & backend
npm run lint

# Verify all 9 Mongoose models & indexes compile cleanly
npm --prefix server run verify:models
```

> **Windows PowerShell Note:** If execution policy blocks `npm.ps1`, substitute `npm.cmd`.

## 18. AI Integration & Deterministic Fallback

- `server/services/aiService.js` calls the Google Gemini REST API (`GEMINI_MODEL`, default `gemini-2.5-flash`) with a 12-second `AbortController` timeout and safe JSON fence parsing.
- When `GEMINI_API_KEY` is omitted, invalid, or the upstream API fails/times out, controllers seamlessly return structured **deterministic fallback** outputs (`source: "deterministic-fallback"`) built from real MongoDB data so workflows stay operational.
- AI routes enforce sliding-window rate limiting (`20` requests per `60s` per user, returning `429 Too Many Requests` with `Retry-After`).

## 19. Security Considerations

- Passwords hashed with `bcryptjs` (`select: false` on Mongoose schema) and excluded from all API responses.
- Secrets stay exclusively in gitignored `server/.env` (never exposed in frontend code or repository history).
- Regex search queries escape special characters (`escapeRegex`) to prevent ReDoS/injection issues.
- Ownership checks prevent cross-user notification reads/deletes (`403`).
- Role tampering via `PUT /api/auth/me` and password modification via `PUT /api/users/:id` are rejected (`403`).
- `Admin` self-demotion, self-deactivation, and self-deletion are blocked (`400`).
- Auth and AI endpoints apply sliding-window rate limiting (`429`).

## 20. Current Project Status

- **Completed Locally:** Full frontend redesign with dual Light/Dark Mode, Express REST API (12 route groups), 9 Mongoose schemas, JWT auth, multi-role RBAC (UI + API), deterministic intent scoring, 4 AI workflows with fallback + rate limiting, ESLint, Vite production build, and functional/RBAC verification against local MongoDB.
- **Not Yet Deployed:** No live public hosting is currently active. Deployment templates (`vercel.json`, [docs/deployment.md](docs/deployment.md)) are prepared for future hosting.
- **Database Note:** **Local MongoDB** (`127.0.0.1:27017/marketpulse`) is currently used as the source of truth. **MongoDB Atlas** connectivity is **still under investigation** due to intermittent raw TLS `SSL alert number 80` handshake failures observed on the current enterprise Wi-Fi network (`Secure Network_2.4G` rotating outbound IPs).

## 21. Known Limitations

- **MongoDB Atlas Connectivity:** Intermittent TLS `SSL alert number 80` errors occur on the current enterprise Wi-Fi network; local MongoDB is used until a stable network test confirms Atlas reliability.
- **External Gemini API Key:** `GEMINI_API_KEY` is not configured in the local test environment, so live LLM responses have not been exercised end-to-end against Google's API yet (deterministic fallback is verified).
- **Email Password Recovery:** Forgot-password email delivery is not configured yet (UI displays an honest notice directing users to an Administrator).
- **Wide CRM Tables on Smaller Screens:** Multi-column tables (`/companies`, `/users`, `/campaigns`) scroll horizontally inside their card containers at `<= 1280px` to preserve column legibility without causing page overflow.
- **In-Memory Rate Limiter:** `createRateLimiter` stores hit windows in memory (suitable for single-instance local/academic use; distributed deployments should use a shared store like Redis).

## 22. Future Improvements

- Complete MongoDB Atlas connectivity verification on a non-enterprise/stable network and migrate data safely.
- Configure live Google Gemini API credentials and add automated CI tests.
- Add real SMTP/transactional email delivery for password resets and notification digests.
- Add automated screenshot assets under `docs/screenshots/`.
- Replace the in-memory rate limiter with Redis when scaling across multiple server instances.

## 23. Screenshots

Screenshot assets can be placed in `docs/screenshots/`:

- **Login (Light & Dark Mode):** `[Placeholder: docs/screenshots/login.png]`
- **Dashboard (Light Mode):** `[Placeholder: docs/screenshots/dashboard-light.png]`
- **Dashboard (Dark Mode):** `[Placeholder: docs/screenshots/dashboard-dark.png]`
- **Companies & Account Details:** `[Placeholder: docs/screenshots/companies.png]`
- **Leads & AI Sales Assistant:** `[Placeholder: docs/screenshots/leads.png]`
- **Campaigns & Account Enrollment:** `[Placeholder: docs/screenshots/campaigns.png]`
- **User Management (Admin):** `[Placeholder: docs/screenshots/users.png]`

## 24. Author Information

- **Project Owner:** Adarsh (`Adarshcode04`)
- **Context:** 6th-Semester B.Tech Computer Science Engineering Project
- **Repository:** [github.com/Adarshcode04/MarketPulse-CRM](https://github.com/Adarshcode04/MarketPulse-CRM)

---

### Further Documentation

- [Architecture Overview](docs/architecture.md)
- [Authentication & RBAC Guide](docs/authentication.md)
- [Database Schema & Relationships](docs/database.md)
- [Deployment Preparation Guide](docs/deployment.md)
