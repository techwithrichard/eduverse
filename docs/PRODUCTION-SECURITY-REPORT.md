# Production Security Review — Eduverse

**Classification:** Internal — Security  
**Version:** 1.0  
**Date:** 2025-03-07  
**Review type:** Principal engineer production security audit (attack surface, privilege escalation, injection, auth bypass, trust boundaries, WebSocket, data exposure, scalability)

---

## Executive Summary

This review assessed the Eduverse codebase as if it would serve **millions of users** in production. The audit identified **critical** unauthenticated access to GraphQL and tRPC (full data and mutation exposure), **high**-severity issues in WebSocket (teacher action abuse and identity spoofing), and **medium**-severity gaps in input validation, rate limiting, and job ownership. **Critical and high findings have been refactored** in code; remaining items are documented with recommended controls.

**Risk summary**

| Severity | Count | Status |
|----------|--------|--------|
| Critical | 4 | **Remediated** (GraphQL/tRPC auth, resolver scoping) |
| High     | 5 | **Remediated** (Socket teacher checks, code:update identity, execute job ownership) |
| Medium   | 6 | Partially remediated; recommendations below |
| Low      | 4 | Accepted / documented |

**Exploitability (pre-fix):** Unauthenticated attackers could list and modify users, sections, audit logs, and projects via GraphQL/tRPC; any classroom participant could emit teacher-only events and spoof identity in code sync; any authenticated user could read other users’ execute job status.

---

## 1. Scope & Methodology

### 1.1 In scope

- **apps/web** — Next.js App Router, API routes, middleware, auth (NextAuth)
- **apps/api** — Express, GraphQL, tRPC, REST /api/v1, Socket.io
- **packages/database** — Prisma schema and seed (no direct SQL reviewed)
- Trust boundaries: user input → API/WebSocket → DB or external
- Authentication and authorization on every sensitive operation
- WebSocket security (auth, event validation, teacher vs student)

### 1.2 Methodology

- Static analysis of all HTTP and WebSocket entry points
- Trace of session/JWT usage and privilege checks
- Identification of client-supplied values used in authorization or identity
- Review of response payloads for PII/enumeration
- Scalability considerations (rate limits, shared state, secrets)

---

## 2. Findings & Remediation

### 2.1 Critical

#### C-1: GraphQL API unauthenticated — full data and mutation access

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/context.ts`, `apps/api/src/resolvers.ts`, `apps/api/src/index.ts` |
| **Description** | GraphQL context had no user identity; resolvers used `ctx.institutionId ?? (await prisma.institution.findFirst())` and `ctx.userId ?? (await prisma.user.findFirst())`, effectively acting as the first user in the DB. Any client could call `createUser`, `updateUser`, `deleteUser`, `auditLogs`, `users`, `institutionStats`, etc. |
| **Impact** | Full privilege escalation: create/update/delete users, read all users and audit logs, mutate academic structure. **CVSS 3.x estimate: 9.8 Critical.** |
| **Remediation** | **Done.** Context now accepts Express `req`, extracts JWT via `extractToken`/`verifyApiToken`, and sets `userId` and `institutionId`. All sensitive queries and all mutations call `requireAuth(ctx)` and scope by `ctx.institutionId` or `ctx.userId`. No fallback to `findFirst()`. |

#### C-2: tRPC API unauthenticated — user and institution data

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/trpc/context.ts`, `apps/api/src/trpc/routers/users.ts`, `institution.ts`, `sections.ts` |
| **Description** | tRPC context had no auth; `users.list`, `users.byId`, `institution.stats`, `institution.bySlug`, `institution.byId`, `sections.list`, `sections.byId` were `publicProcedure` and returned data for any `institutionId` or user `id`. |
| **Impact** | Mass data disclosure (user list, roles, institution stats, sections with enrollments). **CVSS 3.x estimate: 8.6 High (elevated to Critical in combination with C-1).** |
| **Remediation** | **Done.** Context now verifies JWT and sets `userId`/`institutionId`. Introduced `protectedProcedure`; all user, institution, and section procedures use it and scope by `ctx.institutionId`. |

#### C-3: Execute job status — no ownership check

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/routes/v1/execute.ts` |
| **Description** | GET `/api/v1/execute/status/:jobId` returned any job by ID; jobs were not associated with the authenticated user. |
| **Impact** | Any authenticated user could enumerate or guess job IDs and read other users’ job status (and future result/error payloads). **CVSS 3.x estimate: 5.3 Medium (High in multi-tenant).** |
| **Remediation** | **Done.** Jobs store `userId`; GET status returns 404 unless `job.userId === req.user.id`. |

#### C-4: Resolver mutations without institution/user checks

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/resolvers.ts` — `updateUser`, `deleteUser`, `createSection`, `assignTeacher`, `enrollStudent`, `updateRolePermissions`, `updateProjectVisibility`, `forkProject` |
| **Description** | Mutations did not verify that the target resource belonged to the caller’s institution (or, for projects, the caller’s user). |
| **Impact** | Cross-tenant and cross-user mutation (e.g. delete any user, update any project visibility). **CVSS 3.x estimate: 8.1 High.** |
| **Remediation** | **Done.** Each mutation calls `requireAuth(ctx)` and, where applicable, loads the resource and checks `institutionId` or `studentId` against `ctx` before update/delete. |

---

### 2.2 High

#### H-1: WebSocket classroom — teacher-only events not enforced

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/socket/classroom.ts` — `teacher:spotlight`, `teacher:freeze`, `teacher:push-code`, `classroom:start` |
| **Description** | Any socket in the room could emit these events; server did not verify that the sender was the section teacher. |
| **Impact** | Students could freeze screens, spotlight peers, or push code to the class. **CVSS 3.x estimate: 6.5 Medium.** |
| **Remediation** | **Done.** `isTeacherOfSection(userId, sectionId)` added; each teacher event handler awaits it and ignores the event if the caller is not the teacher. |

#### H-2: WebSocket classroom — identity spoofing in code:update

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/socket/classroom.ts` — `code:update` handler |
| **Description** | Server used `payload.userId` in presence and broadcast; client could send arbitrary `userId`. |
| **Impact** | Spoofing another user’s cursor/identity in collaborative editing. **CVSS 3.x estimate: 5.4 Medium.** |
| **Remediation** | **Done.** Handler uses only `socket.data.userId` (from JWT); payload is sanitized (fileId/cursor length and type) and broadcast uses server-derived `userId`. |

#### H-3: WebSocket payload validation

| Field | Detail |
|-------|--------|
| **Location** | `apps/api/src/socket/classroom.ts` — all event payloads |
| **Description** | No schema or length validation on `classroom:join`, `teacher:*`, `code:update` payloads. |
| **Impact** | DoS via huge payloads or malformed data; possible injection if payloads are later rendered. **CVSS 3.x estimate: 4.3 Medium.** |
| **Remediation** | **Done.** Payloads constrained: string slices (e.g. code 64 chars, fileId 256), numeric bounds (e.g. duration ≤ 300), and type checks. |

---

### 2.3 Medium

#### M-1: POST /api/v1/auth/login not rate limited

| Field | Detail |
|-------|--------|
| **Location** | `apps/web/src/middleware.ts` — matcher does not include `/api/v1/auth/login` |
| **Description** | NextAuth callback is rate limited; the separate login route is not. |
| **Impact** | Brute force or credential stuffing against this endpoint. **CVSS 3.x estimate: 5.3 Medium.** |
| **Recommendation** | Apply the same in-memory (or Redis) rate limit to POST `/api/v1/auth/login` in middleware, or deprecate this route in favor of NextAuth-only login. |

#### M-2: GET /api/auth/api-token not rate limited

| Field | Detail |
|-------|--------|
| **Location** | `apps/web/src/app/api/auth/api-token/route.ts` |
| **Description** | Token issuance is not rate limited; an attacker with a valid session could request many tokens. |
| **Impact** | Token abuse or amplification if tokens are long-lived or logged. **CVSS 3.x estimate: 3.7 Low.** |
| **Recommendation** | Rate limit per session or per IP (e.g. 60/minute). |

#### M-3: Next.js API routes — no shared request validation

| Field | Detail |
|-------|--------|
| **Location** | `apps/web/src/app/api/**` — multiple routes |
| **Description** | Request bodies are parsed with `req.json()` and validated ad hoc (e.g. `typeof body.x === "string"`); no shared schema (e.g. Zod). |
| **Impact** | Inconsistent validation; risk of type confusion or oversized payloads. **CVSS 3.x estimate: 4.3 Medium.** |
| **Recommendation** | Introduce a shared validation layer (e.g. Zod schemas) for all API route bodies and query params; enforce max body size. |

#### M-4: Admin user list and PATCH response — full profile and roles

| Field | Detail |
|-------|--------|
| **Location** | `apps/web/src/app/api/admin/users/route.ts`, `[id]/route.ts` |
| **Description** | GET list and PATCH response return full profile and userRoles; useful for UI but increases PII and role exposure if response is ever logged or cached. |
| **Impact** | Data exposure if responses are logged or leaked. **CVSS 3.x estimate: 3.7 Low.** |
| **Recommendation** | Return minimal fields by default; expand only when needed; ensure no logging of full response bodies. |

#### M-5: Login rate limit — in-memory and per-instance

| Field | Detail |
|-------|--------|
| **Location** | `apps/web/src/middleware.ts` |
| **Description** | Rate limit for `/api/auth/callback/credentials` is in-memory; in a multi-replica deployment each instance has its own counter. |
| **Impact** | Effective limit is N × 10 per 15 min (N = number of instances). **CVSS 3.x estimate: 4.3 Medium.** |
| **Recommendation** | Use a shared store (e.g. Upstash Redis) for rate limit state in production. |

#### M-6: GraphQL/tRPC — no rate limit

| Field | Detail |
|-------|--------|
| **Location** | `apps/api` — GraphQL and tRPC handlers |
| **Description** | No per-IP or per-user rate limit on GraphQL or tRPC. |
| **Impact** | DoS or abuse at scale. **CVSS 3.x estimate: 5.3 Medium.** |
| **Recommendation** | Add Express middleware (e.g. rate-limit by IP and optionally by userId from JWT) in front of `/graphql` and `/trpc`. |

---

### 2.4 Low / Informational

| ID | Finding | Recommendation |
|----|---------|----------------|
| L-1 | Auth `console.error` in NextAuth authorize can leak DB/stack to logs | Use structured logging; redact stack in production. |
| L-2 | JWT in api-token includes email, roleNames, institutionId | Acceptable for API scope; ensure tokens are short-lived and not logged. |
| L-3 | Socket connection attempts not rate limited | Optional: rate limit connection attempts per IP. |
| I-1 | Next.js middleware matcher does not include `/api/*` | New API routes are unprotected by default; document that every route must enforce session/JWT. |

---

## 3. Architectural Recommendations

### 3.1 Attack surface reduction

- **Single auth boundary:** Prefer one primary auth path (NextAuth + JWT for API/WebSocket). Consider deprecating POST `/api/v1/auth/login` or folding it into NextAuth-only flows.
- **API route checklist:** For every new Next.js API route, require: (1) session or JWT check, (2) ownership or role check, (3) input validation (schema + length).
- **GraphQL/tRPC:** All operations now require a valid JWT and are scoped; keep a single “public” query (e.g. `health`) for liveness only.

### 3.2 Secure patterns applied

- **JWT in context:** GraphQL and tRPC derive `userId` and `institutionId` from the same JWT used for REST; no client-supplied identity for authorization.
- **Resource ownership:** Every mutation that targets a resource (user, section, role, project, schedule, enrollment) verifies institution or user ownership before update/delete.
- **WebSocket:** Identity only from JWT; teacher actions gated by `isTeacherOfSection`; code:update uses server-derived userId and sanitized payloads.

### 3.3 Scalability and security

- **Secrets:** No long-lived secrets in code; NEXTAUTH_SECRET and DB URLs from env; production startup check for placeholder secret.
- **Rate limiting:** Login is rate limited (in-memory); production should use a shared store and add rate limits for api-token, GraphQL, tRPC, and optionally Socket connections.
- **CORS:** API and Socket.io use `FRONTEND_ORIGIN` or `NEXTAUTH_URL` when set; restrict to known origins in production.

---

## 4. Refactors Completed (Summary)

| Area | Change |
|------|--------|
| **GraphQL** | Context accepts `req`, extracts and verifies JWT; `requireAuth(ctx)` in all sensitive queries and all mutations; institution/user/section/project/role scoped to `ctx.institutionId` or `ctx.userId`; no `findFirst()` fallback. |
| **tRPC** | Context async, extracts JWT; `protectedProcedure` added; users, institution, sections use it and scope by `ctx.institutionId`; `users.list` no longer takes `institutionId` (uses context). |
| **Socket classroom** | `isTeacherOfSection()`; teacher:* and classroom:start only proceed if caller is section teacher; code:update uses only `socket.data.userId`, sanitizes fileId/cursor/duration. |
| **Execute** | Jobs store `userId`; GET status returns 404 unless job belongs to `req.user.id`. |

---

## 5. Appendix — Severity Scale

| Severity | Meaning |
|----------|--------|
| **Critical** | Unauthenticated or trivial privilege escalation; full data/mutation access or equivalent. |
| **High** | Authenticated but wrong trust (e.g. cross-tenant, role bypass); or clear data exposure. |
| **Medium** | Weaker rate limiting, missing validation, or data exposure in edge cases. |
| **Low** | Hardening (logging, token contents, optional rate limits). |
| **Info** | Design notes and best practices. |

---

*End of report. For dependency and secret-scan recommendations, see `docs/SECURITY-AUDIT.md`.*
