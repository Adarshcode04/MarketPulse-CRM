# MarketPulse CRM — Monitoring & Logging Guide

This guide describes the built-in structured logging, request tracing, database monitoring, and health checks used in MarketPulse CRM without paid external monitoring tools.

---

## 1. Log Format & Available Information

The backend uses `backend/utils/logger.js` to emit structured, single-line logs to `stdout` (`INFO`) and `stderr` (`WARN`, `ERROR`) so they are easy to search and read in Render's log viewer:

```text
2026-12-15T01:20:00.000Z [INFO] HTTP request completed {"requestId":"...","method":"GET","route":"/api/companies","statusCode":200,"durationMs":18}
```

### Log Levels
- `INFO`: Startup lifecycle, MongoDB connection/reconnection, graceful shutdown, and `2xx`/`3xx` HTTP requests.
- `WARN`: Client `4xx` HTTP responses, MongoDB disconnection events.
- `ERROR`: Unexpected `5xx` server errors, MongoDB connection errors, and fatal startup failures.

### Automatic Sensitive Data Redaction
`redactSensitive()` in `backend/utils/logger.js` automatically masks:
- Passwords (`password`, `currentPassword`, `newPassword`, `confirmPassword`)
- Reset tokens & SMTP secrets (`resetToken`, `smtpUser`, `smtpPass`)
- JWTs / Bearer tokens (`Authorization`, `token`, `jwt`, `eyJ...` strings)
- Cookies (`cookie`, `set-cookie`)
- Database connection strings (`mongodb://...`, `mongodb+srv://...`, `mongoUri`)
- API keys & secrets (`apiKey`, `geminiApiKey`, `jwtSecret`, `AIza...` keys)
- Query parameters are stripped from logged route paths (`req.originalUrl.split('?')[0]`).

---

## 2. Request Correlation (`X-Request-Id`)

- Every HTTP request receives a unique `requestId` via `backend/middleware/requestLogger.js` (honoring a safe incoming `X-Request-Id` header or generating a UUID v4).
- The `X-Request-Id` header is returned on every response.
- Unexpected `5xx` JSON error responses also include `requestId` so a user or tester can correlate a failed UI action directly with Render logs.

---

## 3. How to Inspect Render Logs

1. Open the **Render Dashboard** → select `marketpulse-crm-api` → **Logs**.
2. Filter by:
   - `[ERROR]` to isolate unhandled server exceptions or MongoDB failures.
   - `[WARN]` to inspect `4xx` client errors, rate-limit `429` responses, or MongoDB disconnects.
   - A specific `requestId` (copied from the browser Network tab `X-Request-Id` response header) to trace a single failing request end-to-end.

---

## 4. Diagnosing HTTP `4xx` and `5xx` Responses

- **HTTP `400` / `409` / `422`:** Expected operational validation or referential-integrity errors (`CastError`, `ValidationError`, duplicate key, invalid payload). Check the API response `message` and `details`.
- **HTTP `401` / `403`:** Authentication or RBAC rejection (missing/expired JWT, inactive user, or insufficient role).
- **HTTP `429`:** Rate limit exceeded (`/api/auth/*`: `30 req / 60s`; `/api/ai/*`: `20 req / 60s`). Check `Retry-After`.
- **HTTP `500`+:** Unexpected server error logged once by `errorHandler.js` with `requestId`, `method`, `route`, `errorName`, and redacted `message`. In `production`, clients receive a sanitized `"Internal Server Error"` message without stack traces.

---

## 5. Database Connection Monitoring & Troubleshooting

`backend/config/db.js` logs lifecycle events via `logger`:
- `connected`: Logged when Mongoose establishes connection (host/database name logged without credentials).
- `disconnected`: Logged at `WARN` if connection drops.
- `reconnected`: Logged at `INFO` when Mongoose recovers.
- `error`: Logged at `ERROR` with MongoDB URIs redacted.

If `database.status` is `disconnected`, check Atlas cluster health, Render outbound IP allowlist in Atlas **Network Access**, and `MONGO_URI` formatting.

---

## 6. Health Endpoint Verification

- **Endpoint:** `GET /api/health` (`backend/controllers/healthController.js`)
- **Behavior:** Checks `mongoose.connection.readyState === 1` in memory (no database writes or expensive queries).
- **Responses:**
  - `200 OK` (`status: "ok"`, `database.status: "connected"`) when healthy.
  - `503 Service Unavailable` (`status: "degraded"`) when disconnected.
  - Omits internal `database.host` and `database.name` fields in `production`.

---

## 7. Recommended Monitoring Improvements (Future)

1. Configure a free uptime ping monitor (e.g., UptimeRobot or Better Stack free tier) targeting `GET /api/health` every 5 minutes to detect outages and reduce cold-start latency.
2. Forward structured JSON logs to a centralized log aggregator if traffic scales beyond Render's built-in log retention.
