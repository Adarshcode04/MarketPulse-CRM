# MarketPulse Frontend Architecture (Phase 1)

## 1. Overview

The MarketPulse frontend is a single-page application (SPA) built with **React 18**, **Vite**, **Tailwind CSS v3**, **React Router DOM v7**, **Lucide React**, and **Recharts**. It is structured to keep presentation, state interactions, routing, utilities, and static datasets cleanly separated.

## 2. Folder Structure

- `src/assets/` — Brand SVG assets (`logo.svg`).
- `src/components/common/` — Reusable design-system primitives (`Button`, `Input`, `Select`, `Card`, `Badge`, `Modal`, `ConfirmDialog`, `Dropdown`, `SearchBar`, `PageHeader`, `Pagination`, `EmptyState`, `LoadingSpinner`).
- `src/components/layout/` — Application chrome (`Sidebar`, `Navbar`).
- `src/components/dashboard/` — Analytics widgets (`StatCard`, `IntentScoreBadge`, `DashboardCharts`).
- `src/components/tables/` — Generic sortable table component (`DataTable`).
- `src/components/forms/` — Reusable validated entity modals (`CompanyFormModal`, `ContactFormModal`, `LeadFormModal`, `CampaignFormModal`, `TaskFormModal`, `UserFormModal`).
- `src/data/` — Centralized static sample datasets mirroring future MongoDB document fields.
- `src/hooks/` — Reusable UI hooks (`useDebounce`, `usePagination`).
- `src/layouts/` — Route wrappers (`AuthLayout`, `DashboardLayout`).
- `src/pages/` — Feature-grouped page views (`auth`, `dashboard`, `companies`, `contacts`, `leads`, `activities`, `campaigns`, `tasks`, `notifications`, `users`, `profile`, `NotFoundPage`).
- `src/routes/` — Centralized router definition (`AppRoutes.jsx`).
- `src/utils/` — Formatting helpers (`formatters.js`) and client-side form validators (`validators.js`).

## 3. Routing Structure

`src/routes/AppRoutes.jsx` defines two layout groups:

1. **Auth Routes (`AuthLayout`)**
   - `/login` → `LoginPage`
   - `/register` → `RegisterPage`
2. **Application Routes (`DashboardLayout`)**
   - `/` → redirects to `/dashboard`
   - `/dashboard` → `DashboardPage`
   - `/companies` → `CompaniesPage`
   - `/companies/:id` → `CompanyDetailsPage`
   - `/contacts` → `ContactsPage`
   - `/leads` → `LeadsPage`
   - `/activities` → `ActivitiesPage`
   - `/campaigns` → `CampaignsPage`
   - `/campaigns/:id` → `CampaignDetailsPage`
   - `/tasks` → `TasksPage`
   - `/notifications` → `NotificationsPage`
   - `/users` → `UserManagementPage`
   - `/profile` → `ProfilePage`
   - `*` → `NotFoundPage`

## 4. Component & Page Organization

- **DataTable + Pagination:** List pages (`CompaniesPage`, `ContactsPage`, `LeadsPage`, `CampaignsPage`, `TasksPage`, `UserManagementPage`) compose `SearchBar`, `Select` filters, `DataTable`, and `Pagination` (via `usePagination` and `useDebounce`).
- **Modals & Destructive Guardrails:** Create/edit actions delegate to dedicated modal components in `src/components/forms/`, while delete actions always route through `ConfirmDialog`.
- **Charts:** `DashboardCharts.jsx` wraps Recharts primitives (`ResponsiveContainer`, `AreaChart`, `BarChart`, `PieChart`) inside `Card` containers so charts resize cleanly across breakpoints.

## 5. Static Data Strategy

All sample entities live in `src/data/*.js` using consistent IDs (`cmp-*`, `cnt-*`, `lead-*`, `act-*`, `camp-*`, `tsk-*`, `ntf-*`, `usr-*`). Detail pages (`CompanyDetailsPage`, `CampaignDetailsPage`) resolve cross-module relationships (associated contacts, leads, activities, tasks, companies) using these shared identifiers.

## 6. Future Backend Integration Approach (Phase 2+)

1. Introduce a `src/services/` API client layer (e.g., Axios or `fetch` wrapper with JWT bearer headers).
2. Replace static dataset imports in pages with asynchronous data-fetching hooks, reusing the existing `LoadingSpinner` and `EmptyState` components.
3. Connect `LoginPage`, `RegisterPage`, `ProfilePage`, and `UserManagementPage` to Express authentication and role-based middleware.
4. Persist CRUD operations from the existing `*FormModal` components directly to REST endpoints without rewriting form validation or table layouts.
