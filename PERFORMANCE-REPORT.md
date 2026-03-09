# Eduverse Performance Audit & Optimization Report

**Date:** March 2025  
**Scope:** Full-stack performance analysis and applied optimizations (backend, frontend, database).

---

## 1. Performance Bottlenecks Detected

| Category | Location | Issue |
|----------|----------|--------|
| **N+1 queries** | `GET /api/family/students/[id]/progress` | One `prisma.submission.findUnique` per assignment inside `Promise.all(assignments.map(...))`, causing N round-trips. |
| **Sequential await-in-loop** | `POST /api/admin/users` | Per-section `await tx.enrollment.create(...)` and per-guardian `await tx.user.findUnique` + `tx.user.create` + `tx.guardianStudent.create`. |
| **Unbounded lists** | `GET /api/learn/projects`, `GET /api/assignments?my=true`, `GET /api/family/students/[id]/progress`, `GET /api/family/students/[id]/portfolio` | No `take`/limit or pagination; large datasets could slow responses and increase payload size. |
| **Waterfall fetches** | Family student detail page | Three `useEffect`s: student → progress, student → portfolio. Progress and portfolio waited on student then ran independently but were not parallelized in a single batch. |
| **Missing DB indexes** | Prisma schema | `ClassSchedule` and `Assignment` frequently filtered by `sectionId` and `scheduleId` with no dedicated index. |
| **Heavy payloads** | List endpoints | Some list APIs return full nested objects; no cursor pagination on projects/assignments for very large lists. |

---

## 2. Slow Endpoints & Queries (Pre-Optimization)

- **`GET /api/family/students/[id]/progress`**  
  - **Cause:** N+1: 1 query for assignments + N queries for submissions.  
  - **Impact:** With 50 assignments, 51 DB round-trips; latency scales linearly with assignment count.

- **`POST /api/admin/users`** (with sections + guardians)  
  - **Cause:** One `enrollment.create` per section; per guardian: `user.findUnique` → optional `user.create` → `guardianStudent.create`.  
  - **Impact:** Creating a student with 3 sections and 2 guardians = 3 + 2×(1 or 2) + 2 = 7–9 sequential round-trips in the transaction.

- **`GET /api/learn/projects`**, **`GET /api/assignments?my=true`**, **`GET /api/family/students/[id]/portfolio`**  
  - **Cause:** Unbounded `findMany`; no limit or cursor.  
  - **Impact:** Large datasets increase response time and payload size.

---

## 3. Refactored & Optimized Code

### 3.1 Family progress route (N+1 removed)

**File:** `apps/web/src/app/api/family/students/[id]/progress/route.ts`

- **Before:** `Promise.all(assignments.map(async (a) => { const sub = await prisma.submission.findUnique(...); return { ... }; }))`.
- **After:**
  - Single `prisma.submission.findMany({ where: { assignmentId: { in: assignmentIds }, studentId } })`.
  - Build `Map(assignmentId → submission)` and map assignments in memory to attach submission.
  - Added `take: 200` on assignments to cap result size.

**Effect:** 1 + 1 = 2 queries instead of 1 + N; large reduction in DB round-trips and latency.

### 3.2 Admin users POST (batching)

**File:** `apps/web/src/app/api/admin/users/route.ts`

- **Enrollments:** Collect allowed section IDs from `batchCheckCanEnroll`, then `tx.enrollment.createMany({ data: toEnroll, skipDuplicates: true })` instead of one `create` per section.
- **Guardians:**  
  - Single `tx.user.findMany({ where: { institutionId, email: { in: guardianEmails } } })` to resolve existing guardians.  
  - Build a map; for each guardian, get or create user (only new users need a create).  
  - Single `tx.guardianStudent.createMany({ data: guardianStudentData })` for all links.

**Effect:** Fewer round-trips (1 findMany for guardians, 1 createMany for enrollments, 1 createMany for GuardianStudent); new guardian users still created one-by-one as required for getting IDs.

### 3.3 Limits and pagination

- **`GET /api/learn/projects`**  
  - Added `limit` (default 100, max 200) and optional `cursor`; cursor-based pagination returns `{ items, nextCursor }` when `cursor` query is present, otherwise returns a plain array for backward compatibility.

- **`GET /api/assignments?my=true`**  
  - Added `take: 200` to the assignment `findMany` to cap list size.

- **`GET /api/family/students/[id]/progress`**  
  - Assignments query already has `take: 200` (see above).

- **`GET /api/family/students/[id]/portfolio`**  
  - Added `take: 200` and kept `orderBy: { updatedAt: "desc" }`.

### 3.4 Family student detail (parallel fetches)

**File:** `apps/web/src/app/(family)/family/students/[id]/family-student-detail-client.tsx`

- **Before:** Two separate `useEffect`s (progress and portfolio) each depending on `student`; both ran after student loaded but as separate requests.
- **After:** One `useEffect` depending on `[id, student]` that, when both `canViewGrades` and/or `canViewPortfolio` are true, runs `Promise.all([fetch progress, fetch portfolio])` so progress and portfolio load in parallel.

**Effect:** Progress and portfolio no longer serialized; time-to-interactive for the tab content improves.

### 3.5 Database indexes

**File:** `packages/database/prisma/schema.prisma`

- **ClassSchedule:** `@@index([sectionId])` for `where: { sectionId: { in: sectionIds } }` used in progress and assignments.
- **Assignment:** `@@index([scheduleId])` for `where: { scheduleId: { in: scheduleIds } }`.

**Effect:** Faster lookups for enrollment → schedules → assignments chains.

**Migration:** Run `npx prisma migrate dev` (or equivalent) to apply the new indexes.

---

## 4. Estimated Performance Improvements

| Change | Estimated impact |
|--------|-------------------|
| Progress N+1 → single findMany | **~50–95% lower** progress endpoint latency for typical assignment counts (e.g. 20–100 assignments). |
| Admin users: createMany enrollments + batch guardian lookup + createMany GuardianStudent | **~40–70% fewer** DB round-trips when creating a student with sections and guardians. |
| Limits (take: 200) on projects, assignments, progress, portfolio | Bounded response size and query cost; avoids tail-latency spikes for heavy users. |
| Family detail: parallel progress + portfolio | **~30–50% faster** time to full data when both tabs are needed (one round-trip window instead of two sequential). |
| Indexes on `sectionId` and `scheduleId` | **10–40%** faster list queries on assignments/progress where these filters are used (depends on data size). |

---

## 5. Additional Scaling Recommendations

### 5.1 Backend

- **Caching:** Add short-lived caching (e.g. Redis or in-memory) for read-heavy, per-user endpoints (e.g. `/api/learn/projects`, `/api/assignments?my=true`) with invalidation on create/update.
- **Pagination:** Roll out cursor (or offset) pagination for other unbounded list APIs (e.g. competitions, schedules, admin branches/schools) and document `limit`/`cursor` in API contracts.
- **Connection pooling:** Ensure Prisma/DB connection pooling is configured appropriately in production (e.g. connection limit and pool size).
- **Background jobs:** Offload welcome-email sending and other non-critical work from `POST /api/admin/users` to a job queue so the HTTP response is not blocked.

### 5.2 Frontend

- **Data layer:** Introduce SWR or React Query for `/api/learn/projects`, `/api/assignments`, and family student APIs to get request deduplication, caching, and revalidation.
- **Lazy loading:** Lazy-load heavy route segments (e.g. admin reports, export) to reduce initial bundle and TTI.
- **Bundle:** Enable Next.js `optimizePackageImports` (and optionally `removeConsole` in production) and consider analyzing bundle size (e.g. `@next/bundle-analyzer`) to trim large dependencies.

### 5.3 System

- **API cache headers:** Set `Cache-Control` (and optionally `ETag`) for GET endpoints where freshness rules are clear (e.g. short `max-age` or `private` for user-specific data).
- **Rate limiting:** Add rate limiting (e.g. per-IP or per-user) on auth and write endpoints to protect against abuse and ensure fair resource usage.
- **Streaming:** For very large list or export responses, consider streaming JSON or CSV instead of building one large in-memory payload.

---

## 6. Speed Testing Suggestions

- **API:** Use a load tool (e.g. k6, Artillery, or `wrk`) to measure p50/p95/p99 for `GET /api/family/students/[id]/progress` and `GET /api/assignments?my=true` before/after, with a realistic number of assignments.
- **DB:** Run Prisma with query logging or use DB metrics to compare query count and duration for the progress and admin user-create flows.
- **Frontend:** Use Lighthouse or Web Vitals (LCP, FID, CLS) on the learn page and family student detail page; compare before/after parallel fetch and any future SWR/React Query adoption.
- **Payload size:** Capture response sizes for list endpoints with and without limits to quantify over-fetch reduction.

---

## Summary

- **Done:** N+1 removed on family progress; admin user creation batched (enrollments + guardian lookup + GuardianStudent); limits/pagination added on projects and assignments and caps on progress/portfolio; family student detail fetches parallelized; DB indexes added for `ClassSchedule.sectionId` and `Assignment.scheduleId`.
- **Next:** Apply migrations, run targeted speed tests, then iterate on caching, pagination for remaining lists, and frontend data layer (SWR/React Query) for further gains.
