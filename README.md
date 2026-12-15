<div align="center">

# MarketPulse CRM

**AI-Powered B2B Sales & Marketing Intelligence Platform**

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)](https://mongoosejs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Recharts](https://img.shields.io/badge/Charts-Recharts%202.15-4F46E5)](https://recharts.org/)
[![Gemini AI](https://img.shields.io/badge/AI-Gemini%20%2B%20Fallback-8B5CF6?logo=googlegemini&logoColor=white)](https://ai.google.dev/)

<p>
  <a href="#project-preview">Preview</a> •
  <a href="#key-features">Features</a> •
  <a href="#ai-integration">AI Workflow</a> •
  <a href="#dashboard-analytics--graphs">Analytics</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#database-design">Database</a> •
  <a href="#installation--setup">Setup</a>
</p>

> **Project Status:** Deployed live on **Netlify** ([https://marketpulse-crm.netlify.app](https://marketpulse-crm.netlify.app)) and **Render** ([https://marketpulse-crm-api.onrender.com](https://marketpulse-crm-api.onrender.com)) with **MongoDB Atlas** (`cluster0.qhq45lb.mongodb.net/marketpulse`).  
> Live Google Gemini API generation is **not yet verified** (`GEMINI_API_KEY` unconfigured on Render; `deterministic-fallback` is active and verified). Admin & Sales Representative RBAC and direct Atlas collection counts require manual/Admin verification.

</div>

---

## Project Preview

All screenshots below were captured directly from the live **MarketPulse CRM** application (`1440×900` desktop viewport) running locally with React, Express, and MongoDB.

### Executive Dashboard — Light & Dark Mode

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard-light.png" alt="MarketPulse Executive Dashboard in Light Mode" width="100%" /><br />
      <sub><b>Dashboard Overview (Light Mode)</b> — Live MongoDB KPI cards &amp; empty-state-safe charts</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard-dark.png" alt="MarketPulse Executive Dashboard in Dark Mode" width="100%" /><br />
      <sub><b>Dashboard Overview (Dark Mode)</b> — Adaptive theme tokens &amp; Recharts palettes</sub>
    </td>
  </tr>
</table>

### Analytics & Charts

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard-charts-light.png" alt="Dashboard Charts in Light Mode" width="100%" /><br />
      <sub><b>Analytics Grid (Light Mode)</b> — Industry distribution &amp; modular chart states</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/dashboard-charts-dark.png" alt="Dashboard Charts in Dark Mode" width="100%" /><br />
      <sub><b>Analytics Grid (Dark Mode)</b> — High-contrast dark surface visualization</sub>
    </td>
  </tr>
</table>

### AI-Powered Workflows

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/company-ai-summary-light.png" alt="Company Details with AI Account Summary and Buying Intent Score" width="100%" /><br />
      <sub><b>AI Account Summary &amp; Intent Breakdown</b> — Verified deterministic fallback &amp; 4-bucket score</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/ai-sales-assistant-dark.png" alt="AI Sales Assistant Modal in Dark Mode" width="100%" /><br />
      <sub><b>AI Sales Assistant (Dark Mode)</b> — Contextual next steps &amp; deal strategy</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/ai-search-dark.png" alt="Natural Language Global Search Overlay" width="100%" /><br />
      <sub><b>Natural Language Global Search (<code>⌘K</code> / <code>Ctrl+K</code>)</b> — Instant cross-module query</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/ai-campaign-generator-light.png" alt="AI Campaign Generator Modal" width="100%" /><br />
      <sub><b>AI Campaign Generator</b> — Structured multi-channel ABM draft generation</sub>
    </td>
  </tr>
</table>

### Core CRM Modules & Authentication

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/companies-dark.png" alt="Companies Directory in Dark Mode" width="100%" /><br />
      <sub><b>Companies Directory (Dark Mode)</b> — Account profiles, filters &amp; intent badges</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/contacts-light.png" alt="Contacts Directory in Light Mode" width="100%" /><br />
      <sub><b>Contacts Directory (Light Mode)</b> — Decision-makers linked to target accounts</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/users-admin-light.png" alt="Admin User Management Page" width="100%" /><br />
      <sub><b>User Management (Admin Only)</b> — RBAC-protected directory &amp; lifecycle controls</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/login-light.png" alt="MarketPulse CRM Login Page" width="100%" /><br />
      <sub><b>Authentication Portal</b> — JWT login with persistent Light/Dark Mode toggle</sub>
    </td>
  </tr>
</table>

---

## About the Project

**MarketPulse CRM** is a full-stack B2B Sales and Marketing Intelligence Platform inspired by enterprise account-based platforms such as Demandbase. It was built as a 6th-semester B.Tech Computer Science Engineering project to demonstrate production-grade architecture, clean UI/UX, relational MongoDB modeling, role-based security, and resilient AI integration.

### Problem It Solves

Growing B2B revenue teams frequently scatter account data, decision-maker contacts, website visitor intent signals, outbound campaigns, and sales follow-ups across disconnected spreadsheets and point tools. Without linking those signals inside one workspace, teams struggle to identify high-intent buyers, coordinate Sales and Marketing handoffs, and protect sensitive administrative operations.

MarketPulse CRM unifies the entire revenue lifecycle in a single application:

- **Account & Stakeholder Tracking:** Structured company profiles linked to verified contacts.
- **Engagement & Buying Intent:** Visitor activities aggregated into an explainable `0–100` intent score.
- **Pipeline & Execution:** 7-stage lead tracking, ABM campaign enrollment, and follow-up tasks.
- **AI Assistance with Safe Fallbacks:** Four AI-powered workflows designed around optional Google Gemini integration with deterministic offline fallbacks.

---

## Key Features

| Module | What It Does |
|---|---|
| **Authentication & Profile** | JWT login/registration, `bcryptjs` hashing, dynamic signed-in user identity across Navbar/Sidebar/Dashboard, profile editing, and dedicated `PUT /api/users/change-password`. |
| **Executive Dashboard** | Live MongoDB KPI cards (`Total Companies`, `Total Contacts`, `Active Leads`, `Active Campaigns`), 6 Recharts visualizations, operational feeds, and separate loading, error, and empty states. |
| **Companies & Account Details** | Full CRUD, search, industry/location/size/status filters, sorting, pagination, linked Contacts/Leads/Activities/Tasks panels, and one-click intent recalculation (`POST /api/companies/:id/recalculate-intent`). |
| **Contacts Directory** | Full CRUD linked to parent companies with department/company filters, search, and detail modal. |
| **Leads Pipeline** | 7-stage pipeline (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), stage quick-filter pills, priority/source filters, and linked Company/Contact records. |
| **Visitor Activities** | Tracks `Pricing View`, `Demo Request`, `Page Visit`, `Whitepaper Download`, `Webinar Attendance`, and `Email Click` events with **Table** and **Timeline** views plus type/impact filters. |
| **Campaigns & Account Enrollment** | Campaign CRUD with date validation and a dedicated Campaign Details page for multi-select company enrollment, duplicate prevention (`409`), removal confirmation, and target count sync. |
| **Follow-up Tasks** | Full CRUD with assignee/priority/status filters and inline status updates (`PATCH /api/tasks/:id/status`). |
| **Notifications** | Owner-scoped inbox with All/Unread/Read tabs, type filters, Navbar/Sidebar unread badges, mark-read, mark-all-read, and delete actions. |
| **User Management (Admin)** | Paginated directory with search, role/status filters, user creation/editing, self-demotion/self-deletion guards, and referential-integrity delete protection. |
| **AI Search (`⌘K` / `Ctrl+K`)** | Global navbar command search routing natural-language queries across companies, contacts, leads, and campaigns. |
| **AI Sales Assistant** | Contextual deal strategy, objection handling, and next-step recommendations launched from the Leads page. |
| **AI Campaign Generator** | Generates structured ABM campaign drafts (objective, channels, messaging, KPIs) directly from the Campaigns page. |
| **AI Account Summary** | Synthesizes account firmographics, contacts, activities, campaigns, and intent signals into Opportunities, Risks, and Recommended Actions on Company Details. |
| **Light & Dark Mode** | Zero-flash theme persistence (`marketpulse_theme` in `localStorage`) using Tailwind `darkMode: 'class'` and CSS custom properties (`--mp-*`), including theme-aware Recharts colors. |

---

## AI Integration

MarketPulse CRM integrates **optional Google Gemini REST API calls** (`gemini-2.5-flash` by default, configurable via `GEMINI_MODEL`) through `server/services/aiService.js` and `server/controllers/aiController.js`.

| AI Feature | Endpoint | UI Location |
|---|---|---|
| **AI Account Summary** | `POST /api/ai/account-summary/:companyId` | Company Details page |
| **AI Sales Assistant** | `POST /api/ai/sales-assistant` | Leads page modal |
| **Natural Language Search** | `POST /api/ai/search` | Top Navbar (`⌘K` / `Ctrl+K`) |
| **AI Campaign Generator** | `POST /api/ai/generate-campaign` | Campaigns page modal |

### AI Request & Fallback Workflow

```mermaid
flowchart LR
    U["Authenticated User (React UI)"] -->|"JWT + Query / Entity ID"| API["Express /api/ai/*"]
    API --> RL["Rate Limiter (20 req / 60s)"]
    RL -->|"429 Too Many Requests"| U
    RL -->|"Allowed"| VAL["Input Validation & MongoDB Context Fetch"]
    VAL --> CHK{"GEMINI_API_KEY configured?"}
    CHK -->|"Yes"| GEM["Google Gemini API (12s AbortController timeout)"]
    GEM -->|"Valid JSON"| RES["Structured AI Response (source: gemini)"]
    GEM -->|"Timeout / Error / Bad JSON"| FB["Deterministic Fallback Engine"]
    CHK -->|"No"| FB
    FB --> RES2["Structured Response (source: deterministic-fallback)"]
    RES --> U
    RES2 --> U
```

### Key Safeguards & Honest Status

- **Deterministic Fallback:** When `GEMINI_API_KEY` is missing, invalid, or the upstream request fails/times out (12-second `AbortController` timeout), MarketPulse returns structured, data-backed responses built directly from MongoDB records (`source: "deterministic-fallback"`).
- **Rate Limiting:** Every `/api/ai/*` endpoint enforces a sliding-window limit of **20 requests per 60 seconds per user**, returning HTTP `429` with a `Retry-After` header.
- **Current Verification Status:** Live Google Gemini generation has **not yet been verified** end-to-end because `GEMINI_API_KEY` is not configured in the local environment. All four UI workflows and backend endpoints have been verified in **deterministic fallback** mode (as shown in the `company-ai-summary-light.png` screenshot above).

---

## Dashboard Analytics & Graphs

The Executive Dashboard (`src/pages/dashboard/DashboardPage.jsx` + `src/components/dashboard/DashboardCharts.jsx`) renders **6 live Recharts visualizations** powered by `GET /api/dashboard/summary` and styled dynamically via `useChartTheme()`. An additional **7th weekly performance chart** renders on `CampaignDetailsPage.jsx`.

| # | Chart Title | Component | Recharts Type | Data Fields |
|---|---|---|---|---|
| 1 | **Lead Generation Trend** | `MonthlyLeadGenerationChart` | `AreaChart` | `month`, `leads`, `qualified`, `converted` |
| 2 | **Leads by Status** | `LeadsByStatusChart` | Donut `PieChart` | `status`, `count` |
| 3 | **Companies by Industry** | `CompaniesByIndustryChart` | Vertical `BarChart` | `industry`, `count` |
| 4 | **Campaign Performance** | `CampaignPerformanceChart` | Grouped `BarChart` | `shortName`, `enquiries`, `convertedLeads` |
| 5 | **High-Intent Companies** | `HighIntentCompaniesChart` | Horizontal `BarChart` | `name`, `intentScore` (domain `0–100`) |
| 6 | **Sales Representative Performance** | `SalesRepPerformanceChart` | Grouped `BarChart` | `rep`, `activeDeals`, `converted` |
| 7 | **Campaign Weekly Performance** | `CampaignDetailsPage` | `BarChart` | `week`, `enquiries`, `conversions` |

Each chart handles **loading**, **API error**, and **empty database** states independently so zero-record collections render clean informational placeholders instead of blank boxes.

### Analytics Aggregation Pipeline

```mermaid
flowchart LR
    DB[("MongoDB Collections<br/>(companies, leads, campaigns, users)")] --> AGG["dashboardController.js<br/>Aggregation Pipelines"]
    ACT[("activities, campaign_accounts, leads")] --> INTENT["intentScoringService.js<br/>Weighted 0-100 Score"]
    INTENT -->|"Updates Company.intentScore"| DB
    AGG --> API["GET /api/dashboard/summary"]
    API --> UI["DashboardPage.jsx"]
    UI --> CHARTS["DashboardCharts.jsx<br/>(6 Recharts Visuals + useChartTheme)"]
```

### Deterministic Buying Intent Score (`server/services/intentScoringService.js`)

Each company's `0–100` intent score is transparently summed across 4 capped buckets:

| Scoring Bucket | Rule | Max Points |
|---|---|---:|
| **Activity History & Impact** | `High: 16`, `Medium: 9`, `Low: 4` per recorded activity | `45` |
| **Recent Interactions (14d)** | `5` points per activity in the last 14 days | `20` |
| **Campaign Engagement** | `Converted: 15`, `Enquired: 12`, `Engaged: 8`, `Targeted: 4`, `Opted Out: 0` | `15` |
| **Lead Stage Progression** | `Converted: 20`, `Negotiation: 18`, `Proposal: 15`, `Qualified: 12`, `Contacted: 8`, `New: 5`, `Lost: 1` | `20` |
| **Total Score** | Clamped `0–100` | **`100`** |

---

## System Architecture

MarketPulse CRM follows a clean separation of concerns across React frontend, Express REST API, service layer, MongoDB persistence, and optional external AI.

```mermaid
flowchart TB
    subgraph Client["Frontend — React 18 + Vite + Tailwind CSS"]
        UI["15 App Routes & Pages<br/>(src/pages/*)"]
        CTX["ThemeContext & AuthContext"]
        SVC["apiClient.js + 11 Domain Services"]
        UI --> CTX
        UI --> SVC
    end

    subgraph Server["Backend — Node.js + Express 4"]
        MW["Middleware<br/>(CORS • Rate Limit • JWT authenticate • RBAC authorize)"]
        CTRL["12 Controllers<br/>(server/controllers/*)"]
        AI_SVC["aiService.js<br/>(Gemini + Fallback)"]
        INT_SVC["intentScoringService.js<br/>(0-100 Weighted Score)"]
        ERR["ApiError & errorHandler"]
        MW --> CTRL
        CTRL --> AI_SVC
        CTRL --> INT_SVC
        CTRL -.-> ERR
    end

    subgraph Data["Database — MongoDB"]
        ODM["Mongoose 8<br/>(9 Normalized Schemas)"]
        MONGO[("Local MongoDB<br/>127.0.0.1:27017/marketpulse")]
        ODM --> MONGO
    end

    subgraph External["External Service (Optional)"]
        GEMINI["Google Gemini REST API<br/>(gemini-2.5-flash)"]
    end

    SVC -->|"REST JSON + Bearer JWT"| MW
    CTRL --> ODM
    AI_SVC -.->|"HTTPS when GEMINI_API_KEY set"| GEMINI
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `18.3`, React Router DOM `7.2`, Tailwind CSS `3.4`, Recharts `2.15`, Lucide React `0.475`, Vite `7.3` |
| **Backend** | Node.js (`>= 20.0.0`, ES Modules), Express `4.21`, `jsonwebtoken` `9.0`, `bcryptjs` `2.4`, `cors` `2.8`, `dotenv` `16.4` |
| **Database** | MongoDB & Mongoose `9.13` (`mongodb` `7.9`, 9 collections with indexes, schema validation, and delete guards) |
| **AI (Optional)** | Google Gemini REST API (`gemini-2.5-flash` default) with built-in deterministic fallback |
| **Quality & Tooling** | ESLint `9.21` (flat config), PostCSS `8.5`, Autoprefixer `10.4` |

---

## Database Design

MarketPulse uses **9 normalized Mongoose models** exported from `backend/models/index.js`:

| Model | Collection | Primary Purpose |
|---|---|---|
| `User` | `users` | Authenticated platform users, roles, status, and bcrypt-hashed passwords (`select: false`). |
| `Company` | `companies` | B2B target accounts, firmographics, status, and computed `intentScore` (`0–100`). |
| `Contact` | `contacts` | Decision-makers and stakeholders linked to a parent `Company`. |
| `Lead` | `leads` | Sales pipeline opportunities linked to `Company`, `Contact`, `Campaign`, and assigned `User`. |
| `Activity` | `activities` | Website visitor telemetry and engagement events impacting intent scoring. |
| `Campaign` | `campaigns` | ABM marketing campaigns with budgets, dates, channels, and status. |
| `CampaignAccount` | `campaign_accounts` | Join collection linking `Campaign` ↔ `Company` with unique compound index preventing duplicates. |
| `Task` | `tasks` | Follow-up action items assigned to users and optionally linked to CRM records. |
| `Notification` | `notifications` | Owner-scoped alerts with read/unread state and entity references. |

```mermaid
erDiagram
    USER ||--o{ LEAD : "assigned to"
    USER ||--o{ TASK : "assigned / created"
    USER ||--o{ NOTIFICATION : "receives"
    COMPANY ||--o{ CONTACT : "has"
    COMPANY ||--o{ LEAD : "generates"
    COMPANY ||--o{ ACTIVITY : "records"
    COMPANY ||--o{ CAMPAIGN_ACCOUNT : "enrolled in"
    CAMPAIGN ||--o{ CAMPAIGN_ACCOUNT : "targets"
    CAMPAIGN ||--o{ LEAD : "influences"
    CONTACT ||--o{ LEAD : "associated with"
    CONTACT ||--o{ ACTIVITY : "triggers"
    LEAD ||--o{ TASK : "follow-up"
    COMPANY ||--o{ TASK : "account task"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string role
        string status
    }
    COMPANY {
        ObjectId _id PK
        string name
        string industry
        string size
        number intentScore
        string status
    }
    CONTACT {
        ObjectId _id PK
        ObjectId company FK
        string name
        string email
        string department
    }
    LEAD {
        ObjectId _id PK
        ObjectId company FK
        ObjectId contact FK
        ObjectId assignedTo FK
        ObjectId campaign FK
        string stage
        string priority
    }
    ACTIVITY {
        ObjectId _id PK
        ObjectId company FK
        ObjectId contact FK
        string activityType
        string intentImpact
    }
    CAMPAIGN {
        ObjectId _id PK
        string name
        string status
        date startDate
        date endDate
    }
    CAMPAIGN_ACCOUNT {
        ObjectId _id PK
        ObjectId campaign FK
        ObjectId company FK
        string engagementStatus
    }
    TASK {
        ObjectId _id PK
        ObjectId assignedTo FK
        ObjectId company FK
        ObjectId lead FK
        string status
        string priority
    }
    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK
        string type
        boolean isRead
    }
```

Referential integrity is enforced before deleting records (`409 Conflict` when dependent entities exist), preventing orphaned references and unintended cascading deletes. See [docs/database.md](docs/database.md) for field-level schemas and indexes.

---

## Role-Based Access Control (RBAC)

Authorization is enforced on **both** the Express backend (`authorize(...roles)`) and the React frontend (`<ProtectedRoute allowedRoles={...} />` + role-aware Sidebar/UI controls).

| Capability | Admin | Sales Manager | Marketing Manager | Sales Representative |
|---|:---:|:---:|:---:|:---:|
| Read Dashboard, Companies, Contacts, Leads, Tasks, Campaigns, Activities | ✅ | ✅ | ✅ | ✅ |
| Create / Edit Companies, Contacts, Leads, Tasks, Activities | ✅ | ✅ | ✅ | ✅ |
| Delete Companies, Contacts, Leads, Tasks | ✅ | ✅ | ❌ (`403`) | ❌ (`403`) |
| Create / Edit / Delete Campaigns & Enroll / Remove Accounts | ✅ | ✅ | ✅ | ❌ (`403`) |
| Access `/users` & Manage Users (`/api/users`) | ✅ | ❌ (`403`) | ❌ (`403`) | ❌ (`403`) |
| Use AI Endpoints (`/api/ai/*`, rate-limited) | ✅ | ✅ | ✅ | ✅ |
| Manage Own Notifications, Profile & Change Password | ✅ | ✅ | ✅ | ✅ |

---

## Application Workflow

### Frontend Routes (`frontend/src/routes/AppRoutes.jsx`)

| Route | Access | Purpose |
|---|---|---|
| `/` | Redirect | Redirects to `/dashboard` (unauthenticated visitors forward to `/login`). |
| `/login`, `/register` | Public | Authentication portal inside `AuthLayout`. |
| `/dashboard` | Authenticated | Executive KPIs, 6 Recharts visualizations, and operational feeds. |
| `/companies`, `/companies/:id` | Authenticated | Account directory and Company Details with AI Summary & intent breakdown. |
| `/contacts` | Authenticated | Decision-maker directory linked to companies. |
| `/leads` | Authenticated | 7-stage sales pipeline with AI Sales Assistant modal. |
| `/activities` | Authenticated | Visitor telemetry stream (Table & Timeline views). |
| `/campaigns`, `/campaigns/:id` | Authenticated | ABM campaigns, AI Campaign Generator, and multi-select account enrollment. |
| `/tasks` | Authenticated | Follow-up task tracker with inline status switching. |
| `/notifications` | Authenticated | Owner-scoped alerts with read/unread filters. |
| `/users` | **Admin Only** | User directory, creation, editing, role control, and deletion guards. |
| `/profile` | Authenticated | Profile editor and secure Change Password form. |
| `*` | Authenticated | `NotFoundPage` fallback route. |

### Backend API Route Groups (`backend/routes/index.js`)

| Route Prefix | Auth | Highlights |
|---|---|---|
| `/api/health` | Public | Service health, uptime, and database status |
| `/api/auth` | Public / JWT | `POST /register`, `POST /login`, `GET/PUT /me` |
| `/api/companies` | JWT | CRUD, filters, pagination, `POST /:id/recalculate-intent` |
| `/api/contacts` | JWT | CRUD with company reference checks & delete guards |
| `/api/leads` | JWT | CRUD with company/contact/rep/campaign validation |
| `/api/tasks` | JWT | CRUD + `PATCH /:id/status` |
| `/api/campaigns` | JWT | CRUD + `POST/DELETE /:id/accounts` enrollment |
| `/api/activities` | JWT | Filtered event list + `POST` activity logging |
| `/api/notifications` | JWT | Owner-scoped list, mark read, mark all read, delete |
| `/api/users` | JWT / Admin | `PUT /change-password` (self) + Admin-only User CRUD |
| `/api/dashboard` | JWT | `GET /summary` live KPIs & chart aggregations |
| `/api/ai` | JWT + Rate Limit | Account summary, sales assistant, NL search, campaign draft |

---

## Project Folder Structure

```text
MarketPulse-CRM/
├── .agents/
│   └── workflows/                # local-dev.md, deploy-check.md
├── frontend/                     # React + Vite + Tailwind CSS app (Netlify base dir)
│   ├── src/
│   │   ├── assets/               # logo.svg
│   │   ├── components/
│   │   │   ├── common/           # Badge, Button, Card, ConfirmDialog, Dropdown, EmptyState,
│   │   │   │                     # Input, LoadingSpinner, Modal, PageHeader, Pagination,
│   │   │   │                     # SearchBar, Select, Skeleton, ThemeToggle
│   │   │   ├── dashboard/        # DashboardCharts, IntentScoreBadge, StatCard
│   │   │   ├── forms/            # Campaign, Company, Contact, Lead, Task, User form modals
│   │   │   ├── layout/           # Navbar, Sidebar
│   │   │   └── tables/           # DataTable
│   │   ├── context/              # AuthContext, ThemeContext (+ context objects)
│   │   ├── data/                 # Shared enum & option lists
│   │   ├── hooks/                # useAuth, useDebounce, usePagination, useTheme
│   │   ├── layouts/              # AuthLayout, DashboardLayout
│   │   ├── pages/                # activities, auth, campaigns, companies, contacts, dashboard,
│   │   │                         # leads, notifications, profile, tasks, users, NotFoundPage
│   │   ├── routes/               # AppRoutes, ProtectedRoute
│   │   ├── services/             # apiClient.js + 11 domain API modules
│   │   ├── utils/                # formatters.js, validators.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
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
├── backend/                      # Node.js + Express + Mongoose API (Render root dir)
│   ├── config/                   # db.js, env.js
│   ├── controllers/              # 12 Express controllers
│   ├── middleware/               # authMiddleware, errorHandler, notFound, rateLimitMiddleware
│   ├── models/                   # 9 Mongoose schemas + index.js
│   ├── routes/                   # 12 Express routers + index.js
│   ├── scripts/                  # verifyModels.js, seedAdmin.js
│   ├── services/                 # aiService.js, intentScoringService.js
│   ├── utils/                    # ApiError.js, queryHelpers.js, token.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── docs/
│   ├── screenshots/              # 12 real application screenshots (Light & Dark Mode)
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

## Installation & Setup

### Prerequisites

- **Node.js** `>= 20.19.0` (or `>= 22.12.0` LTS; includes `npm`)
- **MongoDB** (Local `mongodb://127.0.0.1:27017/marketpulse` or MongoDB Atlas)

### 1. Clone & Install Dependencies

```powershell
git clone https://github.com/Adarshcode04/MarketPulse-CRM.git
cd MarketPulse-CRM

# Install frontend dependencies
npm.cmd --prefix frontend install

# Install backend dependencies
npm.cmd --prefix backend install
```

> On macOS/Linux (or PowerShell where execution policy allows scripts), you can use `npm` instead of `npm.cmd`.

### 2. Configure Environment Variables

Copy the example templates and adjust values locally (**never commit `frontend/.env` or `backend/.env`**):

```powershell
Copy-Item frontend\.env.example frontend\.env
Copy-Item backend\.env.example backend\.env
```

**Frontend (`frontend/.env`)**

| Variable | Example | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Express backend API base URL |

**Backend (`backend/.env`)**

| Variable | Example / Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | Runtime environment (`development` / `production`) |
| `PORT` | `5000` | Express server port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s) |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/marketpulse` | MongoDB URI |
| `JWT_SECRET` | `replace_with_a_long_random_secret_key` | Signing secret for JWT tokens (`>= 32` chars in prod) |
| `JWT_EXPIRES_IN` | `7d` | Token expiry window |
| `BCRYPT_SALT_ROUNDS` | `10` | `bcryptjs` salt rounds |
| `GEMINI_API_KEY` | *(optional)* | Leave blank to use deterministic AI fallback |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Google Gemini model identifier |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | *(optional)* | Backend SMTP configuration for password reset emails |
| `PASSWORD_RESET_URL` | `http://localhost:5173/reset-password` | Frontend reset-password URL used in reset emails |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | *(optional)* | Backend Cloudinary configuration for profile picture uploads |

### 3. Run Locally

```powershell
# Terminal 1 — Start Express backend (http://localhost:5000/api/health)
npm.cmd --prefix backend run dev

# Terminal 2 — Start Vite frontend dev server (http://localhost:5173)
npm.cmd --prefix frontend run dev
```

### 4. Useful Verification Commands

```powershell
# Build production frontend bundle (frontend/dist/)
npm.cmd --prefix frontend run build

# Preview production build (http://localhost:4173)
npm.cmd --prefix frontend run preview -- --host 0.0.0.0 --port 4173

# Run ESLint across frontend
npm.cmd --prefix frontend run lint

# Verify all 9 Mongoose models & indexes compile cleanly
npm.cmd --prefix backend run verify:models

# Audit backend dependencies
npm.cmd --prefix backend audit
```

---

## Security

- **Password Safety:** Hashed with `bcryptjs` in a Mongoose `pre('save')` hook; `password` uses `select: false` and is stripped from API responses.
- **Role & Privilege Protection:** Self-registration as `Admin` is blocked (`403`). `PUT /api/auth/me` rejects `role`, `status`, and `password` changes (`403`). Password updates go strictly through `PUT /api/users/change-password`.
- **Self-Lockout Prevention:** Admins cannot demote, deactivate, or delete their own account (`400`).
- **Input & Query Safety:** Regex search inputs are escaped (`escapeRegex`), and delete operations check references before removing records (`409`).
- **Ownership Isolation:** Notifications are scoped strictly to their recipient (`403` on cross-user access).
- **Rate Limiting:** Auth and AI routes apply sliding-window rate limits returning `429 Too Many Requests`.
- **Secret Hygiene:** `.env` and `server/.env` are gitignored; zero credentials are hardcoded in source files or frontend bundles.

---

## Testing & Quality Assurance

The following results reflect **prior verified test runs** executed on the codebase before this documentation-only README update:

| Verification Check | Result |
|---|---|
| Functional, CRUD, AI Fallback & RBAC Verification | **46 / 46 executed checks passed** (4 frontend RBAC/logout bugs identified, fixed, and re-verified) |
| ESLint (`npm.cmd run lint`) | **0 errors** |
| Production Frontend Build (`npm.cmd run build`) | **Passed** |
| Responsive UI Audits | Verified across `1440×900`, `1024×768`, `768×1024`, and `375×812` |
| Light & Dark Mode Visual Audit | Verified across all 15 routes with zero-flash theme persistence |
| Screenshot Capture Pass (This README Update) | **12 / 12 screenshots captured live**, 0 console errors, 0 failed network requests |

---

## Current Limitations

- **Live Gemini API Unverified:** `GEMINI_API_KEY` is not configured in production, so live Google Gemini responses have not yet been tested end-to-end (deterministic fallback is active and verified).
- **Atlas Direct Inspection & Full RBAC:** Direct Atlas collection/`Admin` counts and live `Admin` / `Sales Representative` RBAC sessions remain pending manual verification (`Sales Manager` E2E flows are verified live).
- **Email Password Recovery & Cloud Avatar Upload:** Forgot/Reset Password (`nodemailer` + SHA-256 single-use tokens) and Cloudinary profile picture upload/removal are implemented and verified offline, but live `SMTP_*` and `CLOUDINARY_*` credentials are not yet configured in production.
- **In-Memory Rate Limiter & Cold Starts:** Suitable for single-instance student/academic deployments; Render Free tier spins down after ~15 min idle (~30–50s cold start).

---

## Future Improvements

- Complete MongoDB Atlas verification on a stable network and migrate data safely.
- Configure live Google Gemini API credentials and add automated CI tests.
- Deploy frontend and backend to public cloud hosting.
- Add transactional SMTP email delivery for password resets and notification digests.
- Replace the in-memory rate limiter with Redis for distributed scaling.

---

## Author

- **Adarsh** — [@Adarshcode04](https://github.com/Adarshcode04)
- **Context:** 6th-Semester B.Tech Computer Science Engineering Project
- **Repository:** [github.com/Adarshcode04/MarketPulse-CRM](https://github.com/Adarshcode04/MarketPulse-CRM)

---

### Additional Documentation

- [Architecture Overview](docs/architecture.md)
- [Authentication & RBAC Guide](docs/authentication.md)
- [Database Schema & Relationships](docs/database.md)
- [Deployment Preparation Guide](docs/deployment.md)
