# MarketPulse Authentication & RBAC Guide (Phase 3)

## 1. How Authentication Works

1. **Password Hashing (`bcryptjs`):** When a user registers, `server/models/User.js` runs a Mongoose `pre('save')` hook that hashes the plain-text password using `bcryptjs` (`BCRYPT_SALT_ROUNDS`, default `10`) before saving to MongoDB. The `password` field has `select: false` so it is never returned by normal queries.
2. **JWT Issuance (`jsonwebtoken`):** On successful registration or login, `server/utils/token.js` signs a JWT containing `{ id, role }` using `JWT_SECRET` and `JWT_EXPIRES_IN` from `server/.env`.
3. **JWT Verification (`authenticate`):** Protected routes use `authenticate` in `server/middleware/authMiddleware.js`, which reads `Authorization: Bearer <token>`, verifies the signature and expiration, loads the user from MongoDB, and attaches `req.user`.
4. **Role-Based Access Control (`authorize`):** Restricted routes chain `authorize(...allowedRoles)` after `authenticate` to enforce access across the 4 supported roles:
   - `Admin`
   - `Sales Manager`
   - `Sales Representative`
   - `Marketing Manager`

---

## 2. Configuring `JWT_SECRET`

1. Copy `server/.env.example` to `server/.env` (never commit `server/.env` — it is listed in `.gitignore`).
2. Set `JWT_SECRET` to a long, random string (at least 32+ characters in production):
   ```env
   JWT_SECRET=your_long_random_secret_string_here
   JWT_EXPIRES_IN=7d
   BCRYPT_SALT_ROUNDS=10
   ```
3. `server/config/env.js` validates `MONGO_URI` and `JWT_SECRET` at startup and fails immediately if either is missing.

---

## 3. Authentication API Endpoints

Base URL: `http://localhost:5000/api/auth`

| Method | Endpoint | Auth Required | Purpose |
|---|---|---|---|
| `POST` | `/register` | No | Register a new user (`Sales Manager`, `Sales Representative`, or `Marketing Manager`; `Admin` self-registration is blocked with `403`) |
| `POST` | `/login` | No | Authenticate with `email` + `password` and receive a signed JWT + user profile |
| `GET` | `/me` (alias `/profile`) | Bearer JWT | Get the currently authenticated user's profile |
| `PUT` | `/me` (alias `/profile`) | Bearer JWT | Update permitted fields (`name`, `email`, `department`, `phone`, `location`); blocks `role`, `status`, or `password` changes (`403`) |
| `GET` | `/admin-check` | Bearer JWT + `Admin` | Verify RBAC enforcement (`403` for non-Admin roles) |

---

## 4. Testing with Postman

1. Start the backend server:
   ```powershell
   npm.cmd --prefix server start
   ```
2. **Register a User (`POST http://localhost:5000/api/auth/register`)**:
   - Body → `raw` → `JSON`:
     ```json
     {
       "name": "Riya Kapoor",
       "email": "riya@company.com",
       "password": "password123",
       "role": "Sales Manager"
     }
     ```
   - Expected: `201 Created` with `token` and `user` (no `password` field).
3. **Login (`POST http://localhost:5000/api/auth/login`)**:
   - Body → `raw` → `JSON`:
     ```json
     {
       "email": "riya@company.com",
       "password": "password123"
     }
     ```
   - Expected: `200 OK` with `token` and `user`. Copy the `token` value.
4. **Access Protected Profile (`GET http://localhost:5000/api/auth/me`)**:
   - Authorization → Type: `Bearer Token` → Paste your `token`.
   - Expected: `200 OK` returning your user profile.
5. **Test Role Protection (`GET http://localhost:5000/api/auth/admin-check`)**:
   - Authorization → Type: `Bearer Token` → Paste the `Sales Manager` token.
   - Expected: `403 Forbidden` (`"Access denied. Required role: Admin."`).
   - Repeat with an `Admin` token → Expected: `200 OK` (`"Admin role access verified."`).

---

## 5. Verified Test Results (`2026-12-09`)

Executed against `server/server.js` connected to MongoDB `127.0.0.1/marketpulse`:

| # | Test Case | Expected | Actual |
|---|---|---|---|
| 1 | Register a new user | `201 Created` | `201 Created` (Passed) |
| 2 | Register duplicate email | `409 Conflict` | `409 Conflict` (Passed) |
| 3 | Register without required fields | `400 Bad Request` | `400 Bad Request` (Passed) |
| 4 | Register as Admin | `403 Forbidden` | `403 Forbidden` (Passed) |
| 5 | Login with correct credentials | `200 OK` | `200 OK` (Passed) |
| 6 | Login with wrong password | `401 Unauthorized` | `401 Unauthorized` (Passed) |
| 7 | Login with unregistered email | `401 Unauthorized` | `401 Unauthorized` (Passed) |
| 8 | Access profile with valid JWT | `200 OK` | `200 OK` (Passed) |
| 9 | Access profile without JWT | `401 Unauthorized` | `401 Unauthorized` (Passed) |
| 10 | Access profile with invalid JWT | `401 Unauthorized` | `401 Unauthorized` (Passed) |
| 11 | Access Admin API as Sales Manager | `403 Forbidden` | `403 Forbidden` (Passed) |
| 12 | Access Admin API as Admin | `200 OK` | `200 OK` (Passed) |
| 13 | Update permitted profile fields | `200 OK` | `200 OK` (Passed) |
| 14 | Attempt unauthorized role modification | `403 Forbidden` | `403 Forbidden` (Passed) |
