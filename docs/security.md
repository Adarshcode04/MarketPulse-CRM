# MarketPulse CRM — Security Architecture

This document describes the **currently implemented** security controls in MarketPulse CRM and separates them from **recommended future enhancements**.

---

## 1. Implemented Security Controls

### Authentication & JWT Handling
- **Implementation:** `backend/utils/token.js`, `backend/middleware/authMiddleware.js`, `backend/controllers/authController.js`
- JSON Web Tokens (`jsonwebtoken`) are signed with `env.jwtSecret` and expire according to `env.jwtExpiresIn`.
- Protected routes extract the `Authorization: Bearer <token>` header via `authenticate()`, verify the signature, look up the user in MongoDB, reject inactive accounts, and reject tokens issued before `user.passwordChangedAt`.
- `sanitizeUser()` strips the `password` field before returning user objects in API responses.

### Password Reset & SMTP Email Security
- **Implementation:** `backend/utils/resetToken.js`, `backend/services/emailService.js`, `backend/controllers/authController.js`, `backend/routes/authRoutes.js`
- `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` are protected by `authRateLimiter` (`30` requests / `60` seconds).
- Reset tokens use `crypto.randomBytes(32)` (`64` hex chars); only the SHA-256 hash and `15`-minute expiration are stored in MongoDB (`select: false`).
- `forgotPassword` returns a generic `200` message regardless of whether the email exists (account enumeration protection), and if SMTP delivery fails for an active account, clears the unused token, logs the redacted error, and still returns the same generic `200` response.
- `resetPassword` atomically consumes the matching unused/unexpired token (`findOneAndUpdate`), hashes the new password via `bcryptjs`, and updates `passwordChangedAt` to invalidate prior JWT sessions.
- SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) remain strictly backend-only and are redacted by `logger.js`.

### Profile Picture Upload Security (Cloudinary)
- **Implementation:** `backend/services/cloudinaryService.js`, `backend/controllers/authController.js`, `backend/routes/authRoutes.js`
- `PUT /api/auth/me/avatar` and `DELETE /api/auth/me/avatar` require `authenticate()` and scope all updates to `req.user._id` (users cannot modify another user's avatar).
- `validateImageBuffer()` enforces `2 MB` size limits, allowed MIME types (`image/jpeg`, `image/png`, `image/webp`), and binary magic-byte verification.
- Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) remain backend-only and are redacted by `logger.js`; only the resulting `avatarUrl` and `avatarPublicId` (`select: false`) are stored in MongoDB.

### Password Hashing
- **Implementation:** `backend/models/User.js` (`pre('save')` hook)
- Passwords are hashed using `bcryptjs` with configurable salt rounds (`env.bcryptSaltRounds`).
- Password updates via `PUT /api/users/change-password` verify the current password against the stored hash before saving the new hash.

### Role-Based Access Control (RBAC)
- **Implementation:** `backend/middleware/authMiddleware.js` (`authorize(...allowedRoles)`), `frontend/src/routes/ProtectedRoute.jsx`
- Four roles are enforced: `Admin`, `Sales Manager`, `Marketing Manager`, and `Sales Representative`.
- `POST /api/auth/register` blocks self-registration as `Admin` (`403 Forbidden`).
- `PUT /api/auth/me` and `PUT /api/auth/profile` reject requests attempting to tamper with `role`, `status`, or `password` (`403 Forbidden`).
- `/api/users` User Management endpoints require `Admin` role.

### CORS Configuration
- **Implementation:** `backend/app.js`, `backend/config/env.js`
- `cors` validates incoming `Origin` headers against `env.corsOrigins` (derived from `CORS_ORIGIN` / `CLIENT_URL`) with `credentials: true`.
- Requests from unapproved browser origins do not receive `Access-Control-Allow-Origin`.

### Rate Limiting
- **Implementation:** `backend/middleware/rateLimitMiddleware.js`, `backend/routes/authRoutes.js`, `backend/routes/aiRoutes.js`
- In-memory sliding/fixed-window rate limiting returns HTTP `429` with `Retry-After`:
  - `/api/auth/login` and `/api/auth/register`: `30` requests per `60` seconds.
  - `/api/ai/*`: `20` requests per `60` seconds.

### Input Validation & NoSQL Injection Protection
- **Implementation:** `backend/utils/queryHelpers.js`, `backend/app.js`, Mongoose schemas in `backend/models/`
- Request bodies are bounded to `1mb` (`express.json({ limit: '1mb' })`, `express.urlencoded({ extended: true, limit: '1mb' })`).
- `parseObjectIdFilter()` rejects non-string query values (preventing MongoDB operator injection such as `{$ne: ...}`) and validates `mongoose.Types.ObjectId.isValid()`.
- `escapeRegex()` escapes regex metacharacters before constructing `RegExp` search filters.
- `mongoose.set('strictQuery', true)` is enabled in `backend/config/db.js`.

### Security Headers
- **Backend (`backend/app.js`):** Disables `X-Powered-By`, sets `trust proxy` to `1`, and applies:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
- **Frontend (`frontend/netlify.toml`):** Applies `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy` headers on Netlify responses.

### Environment Variables & Secrets
- **Implementation:** `backend/config/env.js`
- `validateEnv()` fails fast on startup if `MONGO_URI` or `JWT_SECRET` is missing.
- In `production`, `validateEnv()` rejects placeholder `JWT_SECRET` values, requires `JWT_SECRET.length >= 32`, and requires `CORS_ORIGIN` or `CLIENT_URL`.
- `.env` files are excluded via `.gitignore`.

### AI API Key Protection
- **Implementation:** `backend/services/aiService.js`, `backend/controllers/aiController.js`
- `GEMINI_API_KEY` is stored exclusively on the backend and sent via the `x-goog-api-key` HTTP header (never embedded in URLs or exposed to the frontend).
- Requests enforce a `12,000 ms` `AbortController` timeout and fall back to deterministic responses (`source: 'deterministic-fallback'`) when unavailable.

### MongoDB Connection Security & Error Handling
- **Implementation:** `backend/config/db.js`, `backend/middleware/errorHandler.js`
- `sanitizeMongoErrorText()` strips `mongodb://` and `mongodb+srv://` URIs from database error messages.
- `errorHandler()` hides stack traces in `production` and sanitizes unexpected `5xx` errors so internal implementation details are not leaked to API clients.

---

## 2. Recommended Future Enhancements

These controls are **not yet implemented** and are recommended before commercial multi-tenant use:

1. **Token Revocation / Refresh Tokens:** Implement short-lived access tokens with refresh token rotation or server-side revocation on logout/password change.
2. **Distributed Rate Limiting:** Move from per-process in-memory rate limiting to Redis-backed rate limiting if scaling horizontally across multiple Render instances.
3. **Content Security Policy (CSP) & HSTS:** Add an explicit `Content-Security-Policy` header tailored to the frontend assets and API origin.
4. **Password Reset via Email (SMTP):** Add time-limited, single-use password reset tokens instead of Admin-only manual resets.
5. **Audit Trail Collection:** Persist security-sensitive events (logins, role changes, user deletions) in a dedicated immutable audit log.
