# IntentShield — Flask Backend Authentication & Security Contract

This document specifies the **backend endpoints and security controls** that the Flask backend developer must implement to pair with the IntentShield React frontend (`src/services/authService.ts` and `src/services/apiClient.ts`).

> **Important Security Notice:** Frontend route guards (`ProtectedRoute`) improve user experience only. They are **not** a security boundary. Every protected Flask endpoint must independently verify the user's server-side session and authorization.

---

## 1. Required Security Controls

1. **Password Hashing**
   - Use **Argon2id** (`argon2-cffi`) or **bcrypt** (`bcrypt` with cost ≥ 12).
   - Never store, log, or return plain-text passwords or unsalted hashes.
2. **Cookie-Based Sessions**
   - Issue session cookies with:
     - `HttpOnly=True` (inaccessible to JS / XSS)
     - `Secure=True` in production (HTTPS only)
     - `SameSite=Lax` (or `Strict` where compatible; `None` + `Secure` only if frontend and API are cross-site)
   - Store server-side session records (Redis/DB) with explicit idle and absolute expiration.
   - Rotate session IDs on login and privilege changes.
3. **CSRF Protection**
   - Validate `X-CSRF-Token` header on all state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`).
   - Return fresh token via `GET /api/auth/csrf` and/or `X-CSRF-Token` response header (exposed via CORS `expose_headers`).
   - Frontend holds the CSRF token **in memory only** (never in `localStorage`).
4. **Rate Limiting**
   - Apply strict per-IP and per-account rate limits (e.g., `Flask-Limiter`) on:
     - `POST /api/auth/login`
     - `POST /api/auth/register`
     - `POST /api/auth/forgot-password`
     - `POST /api/auth/resend-verification`
   - Return HTTP `429` when exceeded.
5. **Server-Side Input Validation**
   - Re-validate email format, password complexity (min 10 chars, upper/lower, number/symbol), full name length, and terms acceptance server-side.
   - Reject unsafe URLs (`file://`, `javascript://`, private/internal IP ranges for SSRF protection in `/api/analyze`).
6. **Password Reset & Email Verification Tokens**
   - Generate cryptographically random tokens (`secrets.token_urlsafe(32)`).
   - Store only the **SHA-256 hash** of the token in the database.
   - Enforce short expiration (e.g., 30–60 min for resets) and **single-use** invalidation.
7. **Safe Non-Enumerating Error Messages**
   - Login (`401`): always return generic `"Invalid email or password."`
   - Forgot password (`200`): always return `"If an account exists for that email address, a password reset link has been sent."`
   - Register (`409`): avoid confirming private account details; return safe conflict copy.
8. **CORS Configuration**
   - Allow exact frontend origins only (never `*` with credentials).
   - Enable `supports_credentials=True`.
   - Allow header `X-CSRF-Token` and `Content-Type`; expose `X-CSRF-Token`.
9. **Secrets Management**
   - Keep signing keys, DB credentials, SMTP credentials, and AI API keys solely in server environment variables. Never embed them in the frontend bundle.

---

## 2. Expected Authentication Endpoints

All frontend requests use `credentials: 'include'` and send `X-CSRF-Token` on mutating requests.

### `GET /api/auth/csrf`
Returns a CSRF token bound to the caller's session/cookie.
```json
{ "csrfToken": "random-token-string" }
```

### `GET /api/auth/me`
Checks current server session cookie.
- **200 OK (authenticated):**
```json
{
  "authenticated": true,
  "csrfToken": "optional-rotated-token",
  "user": {
    "id": "usr_123",
    "fullName": "Alex Rivera",
    "email": "alex@example.com",
    "emailVerified": true,
    "role": "consumer",
    "createdAt": "2026-12-01T10:00:00Z",
    "lastLoginAt": "2026-12-26T12:00:00Z"
  }
}
```
- **401 Unauthorized (unauthenticated or expired):** `{ "authenticated": false, "user": null }`

### `POST /api/auth/register`
Request:
```json
{
  "fullName": "Alex Rivera",
  "email": "alex@example.com",
  "password": "StrongPassword!123",
  "acceptTerms": true
}
```
Response (`201 Created`):
```json
{
  "requiresVerification": true,
  "message": "Account created. Check your email to verify your address before signing in."
}
```
*(Or set `requiresVerification: false` and include `user` + HttpOnly session cookie if immediate sign-in is enabled.)*

### `POST /api/auth/login`
Request:
```json
{
  "email": "alex@example.com",
  "password": "StrongPassword!123",
  "rememberMe": false
}
```
- Sets `HttpOnly`, `Secure` (prod), `SameSite=Lax` session cookie.
- Response (`200 OK`): `{ "user": { ...AuthUser }, "csrfToken": "..." }`
- Invalid (`401`): `{ "error": "Invalid email or password." }`
- Rate limited (`429`): `{ "error": "Too many attempts. Please wait before trying again." }`

### `POST /api/auth/logout`
- Invalidates server-side session record and clears session cookie.
- Response: `204 No Content` (or `200 OK` JSON).

### `POST /api/auth/forgot-password`
Request: `{ "email": "alex@example.com" }`
Response (`200 OK`, always non-enumerating):
```json
{ "message": "If an account exists for that email address, a password reset link has been sent." }
```

### `POST /api/auth/reset-password`
Request: `{ "token": "token-from-email", "password": "NewStrongPassword!123" }`
- Invalidates all existing sessions for that user upon success.
- Response (`200 OK`): `{ "message": "Your password has been updated. You can now sign in." }`
- Invalid/expired (`400` or `410`): `{ "error": "Reset link is invalid or expired." }`

### `POST /api/auth/verify-email`
Request: `{ "token": "token-from-email" }`
Response (`200 OK`): `{ "message": "Your email address has been verified." }`

### `POST /api/auth/resend-verification`
Request: `{ "email": "alex@example.com" }`
Response (`200 OK`): `{ "message": "If your account requires verification, a new confirmation link has been sent." }`

---

## 3. Protected Scan Endpoints

- `POST /api/analyze` — Require valid authenticated session + CSRF token. Scope saved scans to `current_user.id`.
- `GET /api/scans` — Return **only** scan records belonging to `current_user.id`.
- `GET /api/scans/<id>` — Verify record ownership (`scan.user_id == current_user.id`) before returning (`403`/`404` otherwise).
- `GET /api/health` — Public health check (`{ "status": "ok", "version": "1.0.0" }`).
