# Privacy Policy (Draft)

> [!IMPORTANT]
> **Academic Project Draft:** MarketPulse CRM is an academic B.Tech CSE project. This document is a **draft for educational and planning purposes only** and **must be reviewed by qualified legal counsel** before any commercial, public, or regulated production deployment. No legal compliance or regulatory certification (such as GDPR, CCPA, or SOC 2) is claimed.

---

## 1. Information Collected

### User Account Information
- Name, email address, hashed password (`bcryptjs`), assigned role (`Admin`, `Sales Manager`, `Marketing Manager`, `Sales Representative`), and account status (`Active`, `Inactive`, `Pending`).

### Business and CRM Records
- Company profiles, contact details (names, emails, phone numbers, job titles), leads, sales tasks, marketing campaigns, campaign enrollments, activity logs, and in-app notifications entered by authorized users.

### Operational & Diagnostic Logs
- Server access and error metadata including timestamps, request IDs, HTTP methods, route paths, response status codes, and request durations. Passwords, JWT tokens, authorization headers, cookies, API keys, and MongoDB connection strings are excluded/redacted from logs.

---

## 2. AI-Related Data Processing

- When AI features (Account Summary, Sales Assistant, Natural Language Search, Campaign Generator) are triggered by an authenticated user, relevant CRM prompt context is processed on the backend.
- If `GEMINI_API_KEY` is configured on the server, prompt context is transmitted over HTTPS to Google's Gemini REST API (`generativelanguage.googleapis.com`).
- If `GEMINI_API_KEY` is not configured or the upstream request fails, the backend generates a local `deterministic-fallback` response without external transmission.

---

## 3. Data Storage & Third-Party Services

| Component | Service / Provider | Purpose |
|---|---|---|
| Frontend Hosting | Netlify | Serves the React single-page application |
| Backend API Hosting | Render | Runs the Node.js / Express REST API |
| Database | MongoDB Atlas | Stores user accounts and CRM records |
| Optional AI Inference | Google Gemini API | Generates optional AI summaries, drafts, and search filters |

---

## 4. Data Retention

- CRM and user account records persist in MongoDB until updated or deleted by an authorized user or administrator.
- Operational stdout/stderr logs are retained according to Render's hosting log retention window.

---

## 5. Security Measures

- Transport encryption via HTTPS on Netlify, Render, MongoDB Atlas, and Gemini API endpoints.
- Passwords stored only as salted `bcryptjs` hashes.
- JWT-based authentication and role-based access control on API endpoints.
- Strict CORS origin allowlist and HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

---

## 6. User Data Deletion Considerations

- Administrators can manage or delete user accounts via the User Management module (`/users`).
- Referential integrity checks prevent accidental orphan deletions (`409 Conflict` when dependent records exist).
- Before commercial operation, formal data-export and account-erasure workflows should be reviewed and implemented to satisfy applicable privacy laws.
