# Eduverse Code — Development Todo

Generated from `requirements.md`. Track all development work here. Use `[ ]` / `[x]` for progress.

---

## 1. Project & Monorepo Setup

- [x] Initialize monorepo: `eduverse-code/` with `apps/`, `packages/`, root config
- [x] Configure **Turbo** (`turbo.json`) for build pipeline
- [x] Set up **Docker Compose** (PostgreSQL 15, Redis) for local dev
- [x] Create **apps/web** — Next.js 14 (App Router)
- [x] Create **apps/api** — Express GraphQL server
- [x] Create **apps/admin** — Vite + React admin dashboard
- [x] Create **packages/ui** — shared component library
- [x] Create **packages/config** — Tailwind, ESLint configs
- [x] Create **packages/types** — global TypeScript definitions
- [x] Create **packages/utils** — shared utilities
- [x] Create **packages/database** — Prisma schema + migrations
- [x] Configure **React 18 + TypeScript 5**, **Tailwind 3.4**, **Radix UI**, **Framer Motion**
- [x] Configure **Zustand + TanStack Query** for state
- [x] Set up **Sentry + LogRocket** (or placeholders) for monitoring

---

## 2. Database (Prisma)

- [x] Add full Prisma schema (Section 3): all models and enums
- [x] Multi-tenancy: `Institution`, `Branch`
- [x] User & RBAC: `User`, `Role`, `UserRole`
- [x] Academic: `AcademicYear`, `GradeLevel`, `Section`, `Subject`, `ClassSchedule`, `Enrollment`
- [x] Curriculum: `CurriculumItem`
- [x] Projects: `Project` (with fork relation)
- [x] Assignments: `Assignment`, `Submission`
- [x] Competitions: `Competition`, `CompetitionEntry`
- [x] Privacy: `PrivacySetting`
- [x] Audit: `AuditLog`
- [x] Guardians: `GuardianStudent`
- [x] Generate and run initial migrations
- [x] Seed data: 1 institution, 2 branches, 3 grade levels (6,7,8), 6 sections, 10 users (1 admin, 3 teachers, 6 students), 2 subjects (CS-101, CS-102)
- [x] Prisma Client singleton + soft-delete middleware (if required)

---

## 3. Authentication & RBAC

- [x] **NextAuth.js**: credentials provider + JWT strategy
- [x] Login page with institution slug / subdomain detection (e.g. `acme.eduverse.local`)
- [x] Route protection middleware (permission-based)
- [x] Permission helpers: `checkPermission(user, resource, action, context)`
- [x] `requirePermission()` HOC (or equivalent) for components
- [x] `usePermission()` hook
- [x] Role management page with **PermissionMatrix** UI
- [x] User table with role assignment dropdown
- [x] SSO-ready setup (NextAuth providers; config later)
- [x] REST: `POST/refresh/logout` for auth (`/api/v1/auth/*`)

**Acceptance:** Admin can create teacher; teacher cannot access admin-only pages.

---

## 4. API Layer

### 4.1 GraphQL (Apollo)

- [x] Schema: `Institution`, `User`, `UserProfile`, `Permission`, `Branch`, `AcademicYear`, etc.
- [x] Mutations: `createUser`, `updateUser`, `deleteUser`, `bulkImportUsers`
- [x] Mutations: `createAcademicYear`, `createSection`, `assignTeacher`, `enrollStudent`
- [x] Mutations: `createRole`, `updateRolePermissions`
- [x] Mutations: `createProject`, `updateProjectVisibility`, `forkProject`
- [x] Mutations: `createCompetition`, `submitCompetitionEntry`, `judgeEntry`
- [x] Queries: `institutionStats`, `recentActivity`, `pendingApprovals`
- [x] Queries: `users` (filter, pagination), `user(id)`
- [x] Queries: `sections`, `section(id)`
- [x] Queries: `projects` (visibility, studentId, viewerId)
- [x] Queries: `competitions`, `leaderboard`
- [x] Queries: `roles`, `auditLogs`
- [x] Input types and pagination (e.g. `UserConnection`, `PaginationInput`)

### 4.2 REST

- [x] `POST /api/v1/files/upload` (multipart)
- [x] `GET /api/v1/files/:id/download`
- [x] `POST /api/v1/execute/code` (code execution)
- [x] `GET /api/v1/execute/status/:jobId`

### 4.3 tRPC (if used)

- [x] Define tRPC routers for type-safe APIs where specified

---

## 5. Real-time (Socket.io)

- [x] WebSocket server (e.g. alongside Express or Next.js)
- [x] `WebSocket /ws/classroom/:classId` — classroom session
- [x] `WebSocket /ws/notifications/:userId` — push notifications
- [x] Events: `classroom:start`, `classroom:join`
- [x] Events: `code:update` (with OT or sync strategy)
- [x] Teacher: `teacher:spotlight`, `teacher:freeze`, `teacher:push-code`
- [x] Presence/cursors for collaboration (foundation for IDE)

---

## 6. Admin Dashboard (apps/admin or apps/web)

### 6.1 Layout & Shell

- [x] Collapsible sidebar navigation
- [x] Header: logo, global search, notifications, user menu
- [x] Routes: Dashboard, Users, Academic, Competitions, Reports, Settings

### 6.2 Dashboard Page (`/admin/dashboard`)

- [x] Stat cards: Students, Teachers, Classes, Pending (real-time counts + trend)
- [x] Skeleton loading for stats
- [x] Quick actions bar (modals): Add Teacher, Create Class, Send Notice
- [x] Activity feed: infinite scroll, 20 per load; filter (Enrollments, Grades, Projects, System)
- [x] Alerts panel: priority (Critical > Warning > Info), auto-dismiss

### 6.3 Users Page (`/admin/users`)

- [x] Data table: cursor-based pagination (50 rows), multi-column sort, filters (role, status, search debounced 300ms)
- [x] Columns: Avatar+Name, Email, Role badges, Classes count, Status, Last active, Actions
- [x] Row selection + bulk actions bar
- [x] Bulk: Export CSV, Send Message, Change Role, Deactivate (soft delete + reason)
- [x] Add User stepper modal: Basic Info → Role Assignment → Class Assignment (optional) → Review & Submit
- [x] “Send welcome email” toggle
- [x] Edit user drawer; actions: View Profile, Impersonate, Reset Password, Deactivate

### 6.4 Academic Structure (`/admin/academic/structure`)

- [x] Tree view: Grade levels expandable, sections under each
- [x] Section cards: capacity (e.g. 28/30), teacher, status indicators (staffed / unassigned / overcapacity)
- [x] Actions: Edit, View, Assign Teacher, Add Section
- [x] Drag-drop: move student between sections (preserve enrollment history)
- [x] Drag-drop: reorder sections; bulk move with conflict UI

**Stack:** TanStack Table, Radix UI, Tailwind. TypeScript.

---

## 7. RBAC Management UI

- [x] **PermissionMatrix** component: grid (resources × actions), scope (All / Assigned / Own / None)
- [x] Visual diff for unsaved permission changes
- [x] “Copy from Role” dropdown
- [x] Warnings for conflicting permissions (e.g. delete without read)
- [x] Optional JSON editor for advanced users

---

## 8. Student Coding IDE (CodeWorkspace)

- [x] Layout: resizable panels (e.g. `react-resizable-panels`)
- [x] File explorer sidebar (project tree)
- [x] Editor area: **Blockly** (blocks) and **Monaco** (text); switch by mode
- [x] Mode by age: 6–8 blocks only; 9–11 blocks default + “See Code”; 12+ text default; 15+ full IDE (terminal, Git if specified)
- [x] Live preview panel (iframe sandbox)
- [x] Console / output panel
- [ ] Real-time collaboration: cursor presence (colored cursors, names)
- [ ] Follow mode (view follows teacher)
- [ ] Optional: audio/video toggle, conflict handling for simultaneous edit
- [x] Project save/load and version history
- [x] Visibility selector (Private / Class / School / Public) with privacy copy

**Acceptance:** Toggle block ↔ text; code representation consistent in both.

---

## 9. Assignments & Grading

- [ ] Assignment CRUD (create, edit, delete) linked to ClassSchedule
- [ ] Assignment types: Project, Coding Challenge, Quiz, Peer Review
- [ ] Rubric and optional auto-test cases (for auto-grading)
- [ ] Starter code / template project
- [ ] Submission flow: submit → auto-grade (if tests) → teacher queue → grade/feedback → student view
- [ ] Optional: “Request regrade” and teacher update
- [ ] Due dates, late submission rules (`allowLateSubmit`)

---

## 10. Competition Module

- [ ] Competition list page: filters (scope, status, type)
- [ ] Competition detail: registration, rules, eligibility check, countdown
- [ ] **CompetitionArena**: problem panel, code editor, language selector, test runner, submit + confirmation
- [ ] Arena states: Registration → Active → Judging → Results
- [ ] Leaderboard: real-time (e.g. 10s refresh), final, historical (filters)
- [ ] Leaderboard metrics: XP, Problems Solved, Competition Wins; timeframe (Week, Month, All Time)
- [ ] Privacy-aware display names (ANONYMOUS, INITIALS, USERNAME, REAL_NAME)
- [ ] Top 3 podium + scrollable list
- [ ] Judging UI for teachers (score, feedback, approve)

Use Framer Motion for transitions.

---

## 11. Business Logic

### 11.1 Privacy Engine

- [ ] `canViewProject(viewer, project)` — owner, visibility (PRIVATE/CLASS/SCHOOL/PUBLIC), teacher, parental consent
- [ ] `getLeaderboardDisplayName(student, viewer)` — respect PrivacySetting (leaderboardVisibility, guardian)
- [ ] Enforce privacy in GraphQL resolvers and REST handlers

### 11.2 Enrollment Rules

- [ ] Block enrollment in two sections of same grade at once
- [ ] Enforce section max capacity; optional waitlist
- [ ] Preserve transfer history (audit)
- [ ] Auto-unenroll from previous year when new academic year starts

### 11.3 Grading Workflow

- [ ] Implement flow: submit → auto-grade → teacher review → grade/feedback → student view → optional regrade

---

## 12. File Storage & Code Execution

- [ ] **AWS S3 + CloudFront**: upload, download, signed URLs (or local/minio for dev)
- [ ] **Docker + Judge0** (or equivalent): sandboxed code execution, multi-language
- [ ] REST integration: `/api/v1/execute/code`, `/api/v1/execute/status/:jobId`

---

## 13. Search

- [ ] **Meilisearch** (or mock): index users, projects, content as per spec
- [ ] Global search (e.g. Command+K) with Meilisearch/mock

---

## 14. Notifications

- [ ] In-app notifications (list + read state)
- [ ] Event → channel mapping: Assignment posted, Grade published, Competition starting, Project featured, Account approval
- [ ] Channels: In-app, Email (and SMS/Slack where specified)
- [ ] Real-time delivery via `/ws/notifications/:userId`

---

## 15. Parent / Guardian Portal

- [ ] Guardian view: read-only progress (grades, assignments, projects as allowed)
- [ ] Respect `GuardianStudent` (canViewGrades, canViewPortfolio, canCommunicate)
- [ ] Parent-facing dashboard or minimal read-only section

---

## 16. Integration & App Router (Next.js)

- [ ] App Router structure: `/(admin)/admin/*`, `/(student)/learn/*`, `/(auth)/login`, `register`
- [ ] API routes for GraphQL and REST
- [ ] Role-based navigation (admin vs teacher vs student vs parent)
- [ ] Global search (Command+K)
- [ ] Notification bell + real-time indicator
- [ ] Settings: profile, privacy, preferences
- [ ] Error boundaries and loading states
- [ ] Dark mode toggle + system preference detection

---

## 17. Enterprise & Compliance (Phase 4)

- [ ] Advanced RBAC builder (custom roles, permission templates)
- [ ] Multi-branch support (branch-scoped data and UI)
- [ ] API integrations: LMS, SIS (stub or first connector)
- [ ] Data export/backup (e.g. CSV, JSON, scheduled)
- [ ] Compliance auditing (audit log queries, retention, export)

---

## 18. Polish & Non-Functional

- [ ] Mobile-responsive layouts (admin, student IDE, competitions)
- [ ] Accessibility (Radix, a11y labels, keyboard nav)
- [ ] i18n/l10n if required
- [ ] E2E tests for: admin create teacher/class, teacher create assignment, student submit, parent view
- [ ] Performance: lazy loading, code split, query caching (TanStack Query)

---

## Phase Summary (from requirements.md)

| Phase   | Focus              | Weeks  |
|---------|--------------------|--------|
| Phase 1 | Foundation         | 1–4    |
| Phase 2 | Core Learning      | 5–8    |
| Phase 3 | Advanced Features   | 9–12   |
| Phase 4 | Enterprise         | 13–16  |

**Final acceptance:**  
Admin: login, create teacher, create class, assign teacher.  
Teacher: create assignment, view student progress.  
Student: code project, submit assignment, join competition.  
Parent: view child progress (read-only).  
Privacy rules enforced everywhere.
