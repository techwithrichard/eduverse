# Security Audit Report — Eduverse

**Date:** 2025-03-07  
**Scope:** Full codebase (apps/web, apps/api, packages)  
**Method:** Static analysis for OWASP Top 10 and common vulnerabilities.

---

## Executive Summary

The codebase uses **parameterized queries (Prisma)** (no raw SQL), **bcrypt** for passwords, and **NextAuth** with JWT. Several issues were found: **open redirect** after login, **unauthenticated API routes** and **Socket.io trust of client-provided userId**, **weak default password** for new users, **file upload** without auth/size/type limits, and **missing rate limiting** on auth. Recommended fixes and best practices are below.

---

## 1. Open Redirect (Login callbackUrl)

| Field | Detail |
|-------|--------|
| **Risk level** | **Medium** |
| **Location** | `apps/web/src/app/(auth)/login/page.tsx` (line 56–57) |
| **Explanation** | After successful login, `callbackUrl` is taken from URL search params and used in `window.location.href = callback` without validation. An attacker can send `?callbackUrl=https://evil.com` so the user is redirected to an external site after login (phishing, credential theft). |
| **Secure fix** | Allow only same-origin or relative paths: if `callback` is not a single `/` or does not start with `/`, use `"/"`. Optionally allow same-origin absolute URLs. |

---

## 2. Unauthenticated REST API (files + execute)

| Field | Detail |
|-------|--------|
| **Risk level** | **High** |
| **Location** | `apps/api/src/routes/v1/files.ts`, `apps/api/src/routes/v1/execute.ts`; mounted at `/api/v1` in `apps/api/src/index.ts` |
| **Explanation** | File upload (`POST /api/v1/files/upload`) and code execution stubs have **no authentication**. Any client can upload files or create “jobs.” CORS is `cors()` (any origin). Enables abuse, DoS, and storage/bandwidth consumption. |
| **Secure fix** | Add authentication middleware (JWT or session) to `/api/v1` and require valid token for upload/execute. Restrict CORS to known origins in production. |

---

## 3. Socket.io Trusts Client-Provided userId

| Field | Detail |
|-------|--------|
| **Risk level** | **High** |
| **Location** | `apps/api/src/socket/notifications.ts` (line 9), `apps/api/src/socket/classroom.ts` (lines 50, 60) |
| **Explanation** | `userId` (and `classId`) are taken from handshake query/auth and used to join rooms (`user:${userId}`). A client can send any `userId` and receive that user’s notifications or join another class. **Broken access control** and **information disclosure**. |
| **Secure fix** | Do not trust client-supplied identity. Verify identity via signed token (e.g. JWT in handshake auth), validate token server-side, and derive `userId`/`classId` from the token. Only then join rooms. |

---

## 4. Weak Default Password for New Users

| Field | Detail |
|-------|--------|
| **Risk level** | **Medium** |
| **Location** | `apps/web/src/app/api/admin/users/route.ts` (line 118) |
| **Explanation** | New users are created with a **hardcoded** temporary password `"ChangeMe1!"`. If admins do not force a reset or users do not change it, accounts are guessable. Same password for many users amplifies risk. |
| **Secure fix** | Generate a **random** temporary password (e.g. `crypto.randomBytes(16)`) and send it via a secure channel (e.g. email with reset link). Or create users in “must reset password” state and use a one-time token. Never use a single shared default. |

---

## 5. File Upload: No Validation and Header Injection

| Field | Detail |
|-------|--------|
| **Risk level** | **Medium** (High when combined with no auth) |
| **Location** | `apps/api/src/routes/v1/files.ts` |
| **Explanation** | (1) No auth (see §2). (2) No file type or size limit—allows large or malicious file types. (3) Download uses `Content-Disposition: attachment; filename="${meta.name}"` where `meta.name` is `file.originalname`. If an attacker uploads a file with `originalname` containing newlines or quotes, this can lead to **header injection** or response splitting. |
| **Secure fix** | Add auth. Enforce max size (e.g. multer `limits`). Allow only allowlisted MIME types and extensions. Sanitize `filename` for `Content-Disposition`: strip or replace `\r`, `\n`, and `"`, or use a safe generated name and send original name in a safe way (e.g. UTF-8 filename* parameter). |

---

## 6. Missing Rate Limiting on Authentication

| Field | Detail |
|-------|--------|
| **Risk level** | **Medium** |
| **Location** | `apps/web/src/lib/auth/options.ts` (NextAuth credentials), `apps/web/src/app/api/v1/auth/login/route.ts` |
| **Explanation** | Login endpoints have no rate limiting. Attackers can perform **brute-force** or **credential stuffing** against user passwords. |
| **Secure fix** | Add rate limiting (e.g. per IP and/or per email) for login attempts (e.g. 5–10 per 15 minutes). Use middleware or a store (Redis/in-memory). Consider lockout or CAPTCHA after repeated failures. |

---

## 7. NEXTAUTH_SECRET Placeholder in .env.example

| Field | Detail |
|-------|--------|
| **Risk level** | **Low** (Critical if same value used in production) |
| **Location** | `.env.example` (and any deployment using that value) |
| **Explanation** | Example shows `NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"`. If production ever uses this literal value, JWT signing is predictable and **session forgery** is possible. |
| **Secure fix** | Ensure production uses a **strong random secret** (e.g. `openssl rand -base64 32`). Add a startup check that fails if `NEXTAUTH_SECRET` is missing or equals the placeholder. Document in README/deploy docs. |

---

## 8. V1 Login Returns User Info Without Setting Session

| Field | Detail |
|-------|--------|
| **Risk level** | **Low–Medium** |
| **Location** | `apps/web/src/app/api/v1/auth/login/route.ts` |
| **Explanation** | POST returns `{ ok, userId, email }` on success but **does not set a session cookie**. So it’s a “credential check” only. If used by a client that doesn’t then call NextAuth `signIn()`, it leaks “valid user” info and enables enumeration. It also has no rate limiting. |
| **Secure fix** | Either remove this route and use only NextAuth signIn, or have it call NextAuth and set the session server-side and return only a generic success. Add rate limiting in any case. |

---

## 9. CORS and Socket.io origin: "*"

| Field | Detail |
|-------|--------|
| **Risk level** | **Low** (in dev); **Medium** in production |
| **Location** | `apps/api/src/index.ts`: `app.use(cors());`, SocketServer `cors: { origin: "*" }` |
| **Explanation** | Any origin can call the API and connect to WebSockets. In production this allows any site to send authenticated requests if the user has a token (e.g. in a malicious tab). |
| **Secure fix** | In production, set `cors({ origin: process.env.ALLOWED_ORIGINS?.split(",") or ["https://your-app.com"] })` and Socket.io `cors: { origin: process.env.ALLOWED_ORIGINS }`. |

---

## 10. Profile Merge (Prototype Pollution)

| Field | Detail |
|-------|--------|
| **Risk level** | **Low** |
| **Location** | `apps/web/src/app/api/admin/users/[id]/route.ts` (body.profile merged into current profile) |
| **Explanation** | `body.profile` is merged with current profile. If an attacker sends `profile: { __proto__: { ... } }` or `constructor.prototype`, some environments could be affected. Prisma typically stores JSON as-is; risk depends on how this object is used later. |
| **Secure fix** | Validate/sanitize keys: reject keys like `__proto__`, `constructor`, `prototype`, or use a allowlist of known profile fields (firstName, lastName, phone, etc.) and only copy those. |

---

## 11. Seed Default Password in Code

| Field | Detail |
|-------|--------|
| **Risk level** | **Low** |
| **Location** | `packages/database/prisma/seed.ts`: `DEFAULT_PASSWORD = "EduverseDemo1!"` |
| **Explanation** | Seed uses a known password for demo users. If seed is run in production or the same password is reused elsewhere, accounts are guessable. |
| **Secure fix** | Accept default password from env (e.g. `SEED_DEFAULT_PASSWORD`) and fail seed if not set in production. Document that seed is for dev/demo only. |

---

## 12. JSON.parse in Permission Matrix

| Field | Detail |
|-------|--------|
| **Risk level** | **Low** |
| **Location** | `apps/web/src/components/rbac/permission-matrix.tsx` (line 156) |
| **Explanation** | `JSON.parse(jsonText)` on admin-entered JSON. Risk is **prototype pollution** if the result is merged into other objects, or DoS with huge input. |
| **Secure fix** | Validate parsed structure (allowlisted keys/format). Reject or strip `__proto__`/`constructor`/`prototype`. Optionally limit input length. |

---

## What Was Checked and Is Considered Safe

- **SQL injection**: Prisma used throughout; no raw SQL with user input. ✅  
- **Command injection**: No `exec`/`spawn`/`eval` on user input. ✅  
- **XSS**: No `dangerouslySetInnerHTML`/`innerHTML` found; feedback/content rendered as React text (escaped). ✅  
- **CSRF**: NextAuth and same-origin API; state-changing operations use POST and session. Consider explicit CSRF tokens for non-API forms if needed. ✅  
- **Session**: JWT with NEXTAUTH_SECRET, httpOnly cookies (NextAuth default). ✅  
- **Secrets**: No hardcoded API keys; `.env` gitignored; example shows placeholder. ✅  
- **Access control**: Admin/family/learn routes check session and institution/ownership (e.g. family students by guardianId, projects by studentId). ✅  
- **Crypto**: bcrypt with cost 10 for passwords. ✅  
- **Dependencies**: Not scanned here; run `pnpm audit` and keep deps updated. |

---

## Recommended Tools and Practices

1. **Dependency scanning**: `pnpm audit`, Dependabot or Snyk.  
2. **Secrets**: Pre-commit hook with e.g. `gitleaks` or `trufflehog`.  
3. **SAST**: ESLint security plugin, Semgrep, or SonarQube.  
4. **Rate limiting**: `express-rate-limit` (API), or edge/middleware for Next.js.  
5. **Security headers**: Helmet on Express; Next.js headers for CSP, HSTS, X-Frame-Options.  
6. **Logging**: Audit log for auth failures and sensitive actions (already present for admin).  
7. **Input validation**: Zod or similar for all API bodies and query params.  
8. **File upload**: Strict allowlist of MIME types and extensions; max size; virus scan in production.

---

## Summary Table

| # | Vulnerability | Risk | Location |
|---|----------------|------|----------|
| 1 | Open redirect (callbackUrl) | Medium | login/page.tsx |
| 2 | Unauthenticated API (files/execute) | High | apps/api v1 routes |
| 3 | Socket.io trusts client userId | High | socket/notifications, classroom |
| 4 | Weak default password (new user) | Medium | admin users route |
| 5 | File upload validation + header injection | Medium | files.ts |
| 6 | No auth rate limiting | Medium | NextAuth + v1 login |
| 7 | NEXTAUTH_SECRET placeholder | Low | .env.example |
| 8 | V1 login returns user info, no session | Low–Medium | v1/auth/login |
| 9 | CORS / Socket origin "*" | Low–Medium | apps/api index |
| 10 | Profile merge prototype pollution | Low | admin users [id] |
| 11 | Seed default password in code | Low | prisma/seed.ts |
| 12 | JSON.parse in permission matrix | Low | permission-matrix.tsx |

Implementing the **High** and **Medium** fixes is strongly recommended before production.

---

## Implemented Fixes (Post-Audit)

The following were applied in code:

- **Open redirect (login)**: `callbackUrl` is validated to allow only relative paths (starts with `/`, not `//`). Same logic applied to `SignOutButton` for `callbackUrl` prop.
- **File upload**: Added `safeFilename()` to sanitize `Content-Disposition` filename (strip `\r`, `\n`, `"`); 10 MB max size; comment to add auth in production.
- **Profile merge**: Admin PATCH user profile now allowlists keys (`firstName`, `lastName`, `phone`, `username`, `avatar`, `dateOfBirth`) and only allows string/null values to prevent prototype pollution.
- **Default password**: New users get a **random** temporary password (crypto); API returns `tempPassword` in the create response so admin can communicate it securely. Frontend should display once and not persist.
- **NEXTAUTH_SECRET**: In production, app throws at startup if `NEXTAUTH_SECRET` is missing or equals the placeholder.
- **Permission matrix JSON**: Input length limited to 50k characters to reduce DoS risk from huge paste.
- **API auth**: All `/api/v1` routes (files, execute) require a JWT. Get token from Next.js `GET /api/auth/api-token` (with session cookie), then send `Authorization: Bearer <token>` or `?token=<token>`. CORS restricted to `FRONTEND_ORIGIN` or `NEXTAUTH_URL` when set.
- **Socket.io auth**: Notifications and classroom namespaces require JWT in `handshake.auth.token` or `handshake.query.token`. Server derives `userId` from the token. Classroom validates that the user is teacher or enrolled in the section (`classId` = sectionId) before allowing join.
- **Rate limiting**: Login (POST `/api/auth/callback/credentials`) is limited to 10 attempts per 15 minutes per IP (in-memory; use Upstash Redis in production for multi-instance).
- **Security headers**: Next.js sends X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy; HSTS in production only. See `next.config.mjs` headers().
- **.env.example**: Added note to set a strong `NEXTAUTH_SECRET` and optional `FRONTEND_ORIGIN`.

### Ongoing: Dependency audit and secrets

- Run **`pnpm audit`** regularly and upgrade dependencies. As of this audit, `next@14.2.18` has known critical/high advisories; upgrade to at least **14.2.35** (or latest 14.x/15.x) and align `eslint-config-next` with the same Next version.
- Use a **pre-commit secret scan** (e.g. [gitleaks](https://github.com/gitleaks/gitleaks)) to avoid committing secrets. Example: `gitleaks protect --no-git --verbose`.
