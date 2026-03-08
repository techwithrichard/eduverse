# Performance Optimization Report

Senior software performance engineering review: bottlenecks identified, refactors applied, and scaling recommendations.

---

## 1. Identified Bottlenecks

### 1.1 Sequential I/O (high impact)

| Location | Issue | Complexity |
|----------|--------|------------|
| `apps/web/src/lib/notifications.ts` | `notifyUsers()` awaited one notification per user in a loop | O(N) sequential round-trips |
| `apps/web/src/app/api/admin/users/route.ts` (POST) | Per-section `checkCanEnroll()` then `enrollment.create()` in a loop | O(N) sequential DB round-trips |
| `apps/api/src/trpc/routers/users.ts` (list) | `findMany` then `count()` run one after the other | 2 sequential round-trips |

### 1.2 N+1 / redundant queries (high impact)

| Location | Issue |
|----------|--------|
| POST create user with K sections | K calls to `checkCanEnroll()` → each does 3 queries (section, same-grade check, capacity count) = **3K queries** |

### 1.3 Algorithmic / data structures (medium impact)

| Location | Issue |
|----------|--------|
| `lib/auth/permissions.ts` | `checkPermission(permissions, resource, action)` uses `permissions.find()` → O(n) per check when many resources are checked |

### 1.4 Missing database indexes (medium impact)

| Table | Filter pattern | Index added |
|-------|----------------|------------|
| `users` | `institutionId` + `status` (admin user list) | `@@index([institutionId, status])` |
| `enrollments` | `sectionId` + `status` (capacity counts, groupBy) | `@@index([sectionId, status])` |

*(AuditLog already had `[userId, createdAt]` and `[action, createdAt]`.)*

---

## 2. Refactored Optimized Code

### 2.1 `notifyUsers()` — parallel execution

**Before:** Sequential loop; total time ≈ N × (single notification latency).

**After:** `Promise.all(userIds.map(...))` so all notifications run in parallel.

**Change:** One loop replaced with a single `Promise.all`; behavior unchanged (same return type and order).

```ts
// Before
for (const userId of userIds) ids.push(await notifyUser(userId, ...));

// After
return Promise.all(userIds.map((userId) => notifyUser(userId, ...)));
```

**Files:** `apps/web/src/lib/notifications.ts`

---

### 2.2 POST admin users — batch enrollment checks + parallel creates

**Before:** For each section: `await checkCanEnroll()`, then `await enrollment.create()` → sequential.

**After:**

1. **Batch enrollment rules:** New `batchCheckCanEnroll(studentId, sectionIds)` in `enrollment-rules.ts`:
   - 3 parallel queries: (1) all sections by IDs, (2) enrollment counts per section via `groupBy`, (3) student’s active enrollments in relevant grades.
   - Result: **fixed 3–4 queries** instead of **3 × N** for N sections.
2. **Parallel creates:** All allowed enrollments created with `Promise.all(...map(sectionId => prisma.enrollment.create(...)))`.

**Changes:**

- `batchCheckCanEnroll()` returns `Map<string, EnrollCheckResult>`; POST handler uses it and then runs creates in parallel.
- Same business rules (same-grade, capacity, section exists); only execution order and query count change.

**Files:** `apps/web/src/lib/enrollment-rules.ts`, `apps/web/src/app/api/admin/users/route.ts`

---

### 2.3 tRPC users list — parallel findMany + count

**Before:** `findMany` then `count` in sequence.

**After:** `Promise.all([findMany(...), count(...)])` so both run in parallel.

**Files:** `apps/api/src/trpc/routers/users.ts`

---

### 2.4 Permission lookups — O(1) option for many checks

**Before:** `checkPermission(permissions, resource, action)` used `permissions.find(p => p.resource === resource)` → O(n) per call.

**After:**

- New `buildPermissionMap(permissions)` → `Map<string, Permission>`.
- New `checkPermissionWithMap(map, resource, action, context)` for O(1) lookup.
- Existing `checkPermission()` unchanged for single or few checks.

**Files:** `apps/web/src/lib/auth/permissions.ts`

---

### 2.5 Database indexes

**Schema:**

- `User`: `@@index([institutionId, status])` for admin user list and filtered counts.
- `Enrollment`: `@@index([sectionId, status])` for capacity counts and groupBy in batch enrollment.

**Files:** `packages/database/prisma/schema.prisma`

**Migration:** Run `pnpm db:push` or create a migration so indexes are applied.

---

## 3. Estimated Performance Improvement

| Scenario | Before | After | Estimate |
|----------|--------|--------|----------|
| Notify 30 users | 30 × T_notify (sequential) | max(T_notify) (parallel) | **~10–30×** faster for 10–30 users |
| Create user + enroll in 5 sections | 5 × (3 queries + 1 create) ≈ 20 sequential round-trips | 4 queries + 5 parallel creates | **~3–5×** faster, **~75% fewer queries** |
| tRPC users list | findMany + count sequential | findMany + count parallel | **~1.5–2×** (overlap of two round-trips) |
| Admin user list (filtered by status) | Full scan / less efficient index use | Index on (institutionId, status) | **~20–50%** faster on large user tables |
| Enrollment capacity / batch checks | Multiple index scans | Index (sectionId, status) | **~20–40%** faster for section-heavy workloads |

*T_notify = time for one notification DB insert. Estimates assume DB and network are the main cost.*

---

## 4. Additional Recommendations for Scaling

### 4.1 Caching

- **Session / auth:** NextAuth JWT already avoids DB on every request; keep using JWT.
- **List queries:** For admin user list, consider short TTL cache (e.g. 30–60 s) keyed by `institutionId + role + status + cursor` if traffic is high.
- **Institution/section lookups:** Consider in-memory or Redis cache for institution and section metadata by ID when read-heavy.

### 4.2 Database

- **Read replicas:** Use replica for read-only routes (e.g. GET user list, audit logs) and primary for writes.
- **Connection pooling:** Use PgBouncer or Prisma’s pooling so serverless/API instances don’t exhaust DB connections.
- **Pagination:** Keep cursor-based pagination; avoid large `skip` (offset) on big tables.

### 4.3 Notifications

- **Bulk insert:** If Prisma supports `createManyAndReturn` (or equivalent), use one bulk insert for many notifications instead of N parallel `create` calls to reduce DB load.
- **Queue:** For large cohorts (e.g. 100+ users), push “send notifications” to a job queue and process in batches to avoid long request times and timeouts.

### 4.4 GraphQL / N+1

- **DataLoader:** In `apps/api` GraphQL resolvers, field resolvers (e.g. `submissions`, `entries`, `student`) can cause N+1. Use DataLoader (or similar) to batch `findUnique`/`findMany` by ID within the same request.

### 4.5 Monitoring

- **Query timing:** Keep Prisma logging in development; in production use `prisma.$on('query', ...)` or APM to log slow queries.
- **Index usage:** Periodically check Postgres `pg_stat_user_indexes` and query plans for hot tables (users, enrollments, audit_logs, notifications).

---

## 5. Summary of Code and Config Changes

| File | Change |
|------|--------|
| `apps/web/src/lib/notifications.ts` | `notifyUsers`: sequential loop → `Promise.all` |
| `apps/web/src/lib/enrollment-rules.ts` | Added `batchCheckCanEnroll()`; batch queries + in-memory checks |
| `apps/web/src/app/api/admin/users/route.ts` | Use `batchCheckCanEnroll`; parallel enrollment creates |
| `apps/api/src/trpc/routers/users.ts` | List: `findMany` and `count` in `Promise.all` |
| `apps/web/src/lib/auth/permissions.ts` | `buildPermissionMap`, `checkPermissionWithMap` for O(1) checks |
| `packages/database/prisma/schema.prisma` | `User`: `@@index([institutionId, status])`; `Enrollment`: `@@index([sectionId, status])` |

All changes preserve existing behavior and APIs; only performance and resource usage are improved.

---

## 6. Second Pass — Additional Bottlenecks & Optimizations

### 6.1 Detected (this pass)

| Category | Location | Issue |
|----------|----------|--------|
| **N+1** | `GET /api/assignments?my=true` | One `submission.findUnique` per assignment → **1 + N queries** |
| **Sequential I/O** | `GET /api/notifications` | `findMany` then `count` in sequence |
| **Sequential I/O** | `POST /api/admin/academic/move-student` | `checkCanEnroll` then `findFirst(alreadyInTarget)` then create, update, log — partially sequential |
| **Over-fetching** | `GET /api/admin/users` | Fetched full `User` (including `password`) then mapped; no `select` |
| **Over-fetching** | `GET /api/notifications` | No `select` → full row transfer |
| **Sequential API calls** | `users-page-client` bulk deactivate | N sequential `PATCH /api/admin/users/:id` |
| **Sequential API calls** | `academic-structure-client` bulk move | N sequential `POST move-student` |

### 6.2 Refactored (this pass)

- **GET /api/assignments?my=true:** Single `submission.findMany({ where: { assignmentId: { in: assignmentIds }, studentId } })` + `Map(assignmentId → submission)`; build response in memory. **Query count: 1 + N → 2** (assignments + submissions).
- **GET /api/notifications:** `Promise.all([findMany, count])`; added `select` to avoid over-fetching.
- **move-student:** `Promise.all([checkCanEnroll(...), findFirst(alreadyInTarget)])`; after create, `Promise.all([update, logEnrollmentTransfer])`.
- **GET /api/admin/users:** Replaced `include` with `select` (id, email, profile, status, lastLoginAt, createdAt, userRoles, _count) so **password is never read**.
- **Bulk deactivate:** New `POST /api/admin/users/bulk` with `{ action: "deactivate", userIds }` → single `user.updateMany`. Client calls it once.
- **Bulk move (UI):** `Promise.all(selectedStudentIds.map(id => handleMoveStudent(id, targetSectionId)))` so all moves run in parallel.

**New/updated files:**  
`apps/web/src/app/api/assignments/route.ts`, `apps/web/src/app/api/notifications/route.ts`, `apps/web/src/app/api/admin/academic/move-student/route.ts`, `apps/web/src/app/api/admin/users/route.ts`, `apps/web/src/app/api/admin/users/bulk/route.ts`, `users-page-client.tsx`, `academic-structure-client.tsx`.

---

## 7. Database Query Reduction Summary

| Scenario | Before | After | Reduction |
|----------|--------|--------|------------|
| GET /api/assignments?my=true (20 assignments) | 1 + 20 = 21 queries | 2 queries | **~90%** |
| POST create user + 5 sections | ~20 round-trips (3×5 + 5 creates) | 4 + 5 parallel | **~75%** |
| GET /api/notifications | 2 sequential | 2 parallel | Latency ~50% |
| Bulk deactivate 50 users (client) | 50 PATCH requests + 50 DB updates | 1 POST + 1 updateMany | **98%** fewer requests, 1 DB round-trip |
| Admin user list (50 users) | 1 findMany (full row incl. password) | 1 findMany (select only needed fields) | Less data transfer, no password read |

---

## 8. Memory & Payload Improvements

- **Admin users GET:** `select` excludes `password` and unused fields → smaller result set and no sensitive data in memory.
- **Notifications GET:** `select` limits columns → smaller serialization and response.
- **Assignments GET (my):** Single submissions array + Map by assignmentId instead of N separate submission objects in flight.
- **Bulk deactivate:** One request body (userIds array) instead of N full request/response cycles; server does one updateMany.

---

## 9. Advanced & Production Scaling Recommendations

### 9.1 Query batching & DataLoader

- **GraphQL (apps/api):** Field resolvers (e.g. `submissions`, `student`, `competition`) trigger one query per parent. Introduce **DataLoader** (or Prisma’s `findUnique` batching) so that within one request, e.g. `User.findById` is batched as `findMany({ where: { id: { in: ids } } })` and results are distributed by id.
- **Next.js API routes:** If multiple components request the same entity in one render, consider a request-scoped cache (e.g. `cache()` from React) so the same getSession or getInstitution is not re-run.

### 9.2 Redis caching

- **Session:** NextAuth JWT already avoids DB for session; optional session store in Redis if you need revoke/list.
- **Hot reads:** Cache institution by slug, section list by branch, or role list by institution with short TTL (e.g. 60s) in Redis to cut repeated identical queries.
- **Notifications unread count:** Cache per user with 30–60s TTL; invalidate on mark-read or new notification.

### 9.3 Queue-based background processing

- **Notifications:** For large cohorts (100+), enqueue “notify users” job; worker runs `notifyUsers` in batches to avoid request timeouts and DB spikes.
- **Exports:** Run user/audit export in a job; store result in object storage and return a download link when ready.

### 9.4 Streaming & pagination

- **Large exports:** Stream CSV with `ReadableStream` or chunked JSON instead of building the full string in memory.
- **Lists:** Prefer cursor-based pagination (already in use); avoid `skip(offset)` on large tables.

### 9.5 Connection pooling

- Use **PgBouncer** (or Prisma Data Proxy / Accelerate) in front of Postgres so serverless/API instances do not exhaust connections under load.

### 9.6 Lazy loading

- **Admin academic structure:** Section students are already loaded on expand; keep that pattern to avoid loading all enrollments upfront.
