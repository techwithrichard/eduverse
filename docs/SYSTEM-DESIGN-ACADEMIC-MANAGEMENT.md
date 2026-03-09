# Academic Management Module — System Design

This document describes the comprehensive design for the Eduverse academic management module: flexible class structures, academic years, subject management, enrollment, and promotion workflows. It aligns with the existing Prisma schema and APIs while extending them where needed.

---

## 1. Overview & Goals

- **Flexible class structures**: Support grade-based (Grade 6, 7, …), stream-based (Science PCM/PCB, Commerce), and custom classes.
- **Academic years**: Clear lifecycle (upcoming → active → archived) with promotion and year transition.
- **Subject management**: Catalog of subjects (core/elective/extracurricular), assignment to classes/sections, and teacher allocation with hours and primary/assistant roles.
- **Enrollment**: Student placement in sections with capacity, room, and optional subjects; enrollment history and promotion chaining.
- **No breaking changes**: All extensions are additive; existing APIs and UI continue to work.

---

## 2. Entity Mapping: Sketch ↔ Eduverse Schema

| Your sketch       | Eduverse (current)     | Notes |
|-------------------|------------------------|--------|
| **ACADEMIC_YEAR** | `AcademicYear`         | Exists. Add optional `status` semantics: active / archived / upcoming (or derive from dates + `isCurrent`). |
| **CLASS**         | `GradeLevel`           | One per academic year. Name = "Grade 6", "Grade 11 - Science Stream". Extend with `classType`, `description`, `orderIndex`. |
| **SECTION**       | `Section`              | Exists: `gradeLevelId`, `branchId`, `streamId?`, `name`, `room`, `maxCapacity`, `homeroomTeacherId`, `sequence`. |
| **SUBJECT**       | `Subject`              | Exists. Add `category` (core/elective/extracurricular), `credits`, `requiresLab`, `status`. |
| **SUBJECT–CLASS** | New: `SubjectClass` or `ClassSchedule` | Today: subject is assigned per **section** via `ClassSchedule`. Optional: `SubjectClass( subjectId, gradeLevelId, academicYearId, isMandatory, weeklyHours )` for “subject offered in this class” matrix. |
| **SUBJECT–TEACHER** | `ClassSchedule`        | Already: `sectionId`, `subjectId`, `teacherId`. Optional: `TeacherAssignment` with `role` (primary/assistant), `assignedHours`, `validFrom`/`validUntil`. |
| **STUDENT_ENROLLMENT** | `Enrollment`        | Exists: `studentId`, `sectionId`, `status`, `enrolledAt`, `withdrawnAt`. Extend: `academicYearId`, `promotionRemarks`, `previousEnrollmentId`. |
| **STUDENT_ACADEMIC_HISTORY** | New or derived | Optional table for transcript; or derive from Enrollment + Assignment/Submission history. |

---

## 3. Core Entity Relationship (Current + Proposed)

```
┌─────────────────────┐       ┌─────────────────────┐       ┌─────────────────────┐
│  AcademicYear       │       │  GradeLevel (CLASS)  │       │  Section            │
│                     │       │                     │       │                     │
│ • id (PK)           │◄──────┤ • id (PK)            │◄──────┤ • id (PK)            │
│ • institutionId      │       │ • academicYearId (FK)│       │ • gradeLevelId (FK)  │
│ • name "2024-2025"   │       │ • name "Grade 6"     │       │ • branchId (FK)      │
│ • startDate, endDate │       │ • sequence (order)   │       │ • streamId? (FK)     │
│ • isCurrent          │       │ • classType? [enum]  │       │ • name "A", "PCM"    │
│ • status             │       │ • description?       │       │ • room, maxCapacity │
│   [ACTIVE/ARCHIVED/  │       │                     │       │ • homeroomTeacherId │
│    UPCOMING]         │       │                     │       │ • sequence          │
└─────────────────────┘       └─────────────────────┘       └─────────────────────┘
         ▲                               ▲                             ▲
         │                               │                             │
         └───────────────────────────────┴─────────────────────────────┘
                                         │
                               ┌─────────────────────┐
                               │  Enrollment         │
                               │ • studentId (FK)     │
                               │ • sectionId (FK)     │
                               │ • status             │
                               │ • enrolledAt         │
                               │ • academicYearId?    │
                               │ • promotionRemarks?  │
                               │ • previousEnrollmentId? │
                               └─────────────────────┘
                                         │
                               ┌─────────────────────┐
                               │  User (Student)     │
                               └─────────────────────┘
```

- **AcademicYear**: Already exists; ensure `status` (or derived) supports active / archived / upcoming.
- **GradeLevel**: Treat as **Class**. Add `classType` (GRADE_BASED | STREAM_BASED | CUSTOM), `description`, keep `sequence` as display order.
- **Section**: No structural change; already has capacity, room, optional stream.
- **Enrollment**: Add `academicYearId` (denormalized for queries), `promotionRemarks`, `previousEnrollmentId` for promotion chain.

---

## 4. Subject Management Entity

```
┌─────────────────────┐       ┌─────────────────────┐       ┌─────────────────────┐
│  Subject            │       │  ClassSchedule       │       │  (Teacher = User)   │
│                     │       │  (section+subject+   │       │                     │
│ • id (PK)           │◄──────┤   teacher)           │──────►│ • id (PK)           │
│ • institutionId      │       │ • sectionId (FK)     │       │ • profile, etc.     │
│ • code "MAT-101"     │       │ • subjectId (FK)     │       └─────────────────────┘
│ • name "Mathematics" │       │ • teacherId (FK)     │
│ • category? [core/   │       │ • schedule (JSON)    │
│   elective/extra]   │       │ • room?               │
│ • description,       │       │ • status             │
│   credits?,         │       │ • weeklyHours? (opt) │
│   requiresLab?      │       │ • isPrimary? (opt)   │
│ • status             │       └─────────────────────┘
└─────────────────────┘
```

- **Subject**: Add `category` (CORE | ELECTIVE | EXTRACURRICULAR), `credits` (Int?), `requiresLab` (Boolean?), `status` (ACTIVE | INACTIVE). Keep existing `gradeRange`, `prerequisites`, `tools`.
- **ClassSchedule**: Stays the main “subject + section + teacher” link. Optionally add `weeklyHours`, `isPrimary` (primary vs assistant teacher) for teacher-assignment UI.

**Optional: SubjectClass (subject–class matrix)**  
If you want “assign subject to class (grade level)” before creating sections:

- `SubjectClass`: `id`, `subjectId`, `gradeLevelId`, `academicYearId?`, `isMandatory`, `weeklyHours`, `institutionId`.
- Use for “Subject Configuration” dashboard: “Physics assigned to Grade 6–12”, then ClassSchedule fills in per-section teacher.

---

## 5. Enrollment & Promotion

- **Enrollment** (existing): `studentId`, `sectionId`, `status` (ACTIVE | TRANSFERRED_WITHDRAWN | GRADUATED), `enrolledAt`, `withdrawnAt`.
- **Extensions** (additive):
  - `academicYearId` (FK, optional): quick filter by year.
  - `promotionRemarks` (String?): e.g. “Promoted”, “Retained”, “Stream: PCM”.
  - `previousEnrollmentId` (FK → Enrollment?, optional): chain for history and “previous class/section”.

**Promotion workflow (application logic)**  
- No new table required for “promotion run”.
- Use **Enrollment** + **AcademicYear** + **GradeLevel** (and optional **PromotionRule** in config):
  - List active enrollments for current year and apply rules (attendance, grades, disciplinary).
  - Create new enrollments in next year’s sections (new sectionId, new academicYearId), set `previousEnrollmentId` to old enrollment, update old enrollment status to PROMOTED or RETAINED (extend enum if needed).
- **StudentAcademicHistory** (optional): snapshot per year (studentId, academicYearId, classId, sectionId, finalGrade, attendancePct, promotionStatus). Can be derived from Enrollment + submissions/grades or stored for reporting.

---

## 6. Data Model Summary (for developers)

| Model              | Purpose |
|--------------------|--------|
| **AcademicYear**   | id, name, startDate, endDate, isCurrent, status. One per institution per year. |
| **GradeLevel**     | id, academicYearId, name, sequence, classType?, description?. Represents “Class” (grade or stream). |
| **Section**        | id, gradeLevelId, branchId, streamId?, name, room, maxCapacity, homeroomTeacherId, sequence. |
| **Subject**        | id, institutionId, code, name, category?, description, credits?, requiresLab?, status?, gradeRange, prerequisites, tools. |
| **ClassSchedule**   | id, sectionId, subjectId, teacherId, schedule (JSON), room?, status; optional: weeklyHours, isPrimary. |
| **Enrollment**     | id, studentId, sectionId, status, enrolledAt, withdrawnAt; optional: academicYearId, promotionRemarks, previousEnrollmentId. |
| **SubjectClass**   | (Optional) id, subjectId, gradeLevelId, isMandatory, weeklyHours. For “subject offered in class” matrix. |

**Enums / extensions**  
- **ClassType** (on GradeLevel): GRADE_BASED | STREAM_BASED | CUSTOM.  
- **SubjectCategory**: CORE | ELECTIVE | EXTRACURRICULAR.  
- **AcademicYearStatus** or use existing **Status**: ACTIVE | ARCHIVED; “upcoming” = startDate > today.  
- **EnrollmentStatus**: Keep ACTIVE, TRANSFERRED_WITHDRAWN, GRADUATED; add PROMOTED, RETAINED if needed.

---

## 7. API Surface (Existing + Proposed)

**Existing (keep unchanged)**  
- `GET/POST/PATCH` academic structure (years, grade levels, sections) — used by `/admin/academic/structure`.  
- `GET/PATCH` section enrollments, move student, reorder sections, close previous year.  
- Schedules, assignments, submissions APIs.

**Proposed (additive)**  
- **Academic years**: `GET /api/admin/academic/years` (list with status); `POST` create year; `PATCH` set current / archive.  
- **Classes (GradeLevel)**: `POST` create class (with optional sections); `PATCH` update class/sections; support classType and description.  
- **Subjects**: `GET/POST/PATCH` subject catalog; filter by category; optional `GET /api/admin/subjects/class-assignments` (SubjectClass or derived from ClassSchedule).  
- **Teacher assignment**: `GET/PATCH` ClassSchedule by section+subject (teacherId, weeklyHours, isPrimary).  
- **Enrollment**: `POST` enroll (studentId, sectionId, academicYearId?, enrollmentDate?); `PATCH` add promotionRemarks, previousEnrollmentId.  
- **Promotion**: `POST /api/admin/academic/promotions/preview` (list students and suggested next section); `POST /api/admin/academic/promotions/execute` (create new enrollments, link previousEnrollmentId, update old status).  
- **Stream selection**: Use existing section/sectionId; “stream selection” = assign student to one of next year’s sections (e.g. Grade 11 PCM vs PCB); can be a dedicated endpoint or part of enrollment/promotion.

---

## 8. UI Modules (from your sketches)

- **Classes & Enrollment**  
  - Academic year selector; stats (students, classes, sections).  
  - Class structure tree (GradeLevel → Section) with capacity and quick actions (Create Class, Add Section, Bulk Enroll, Process Promotions).  
  - Classes & sections list with filters (e.g. Grade 6–8, 9–10, 11–12, custom).  
  - Create Class modal: name (grade/stream/custom), academic year, description, display order; define sections (name, capacity, room, optional subjects).  
  - Existing academic structure page can be extended to this layout.

- **Student enrollment**  
  - Stepper: Personal details → Academic placement (class/section, optional subject choices) → Guardian setup.  
  - Class/section selection by academic year; show section capacity and subject load; enrollment date and notes.  
  - Reuse existing move-student and section-enrollments APIs.

- **Subject configuration**  
  - Subject catalog (add/edit subject: code, name, category, credits, requiresLab).  
  - Per academic year: “Class assignments” — which subjects per grade/class (SubjectClass or ClassSchedule-derived).  
  - Assignment status matrix (e.g. “Grade 6: 6/6 subjects assigned”).  
  - Subject detail: tabs Overview, Class Assignments, Teacher Allocation, Settings.

- **Teacher assignment**  
  - Per ClassSchedule (section + subject): assign primary (and optional assistant) teacher; show available hours; optional schedule distribution.  
  - Use existing ClassSchedule.teacherId; add UI for weeklyHours and isPrimary if fields exist.

- **End-of-year promotion**  
  - Step 1: Review current year (totals, eligible, requires review, discontinued).  
  - Step 2: Configure promotion rules (attendance, pass criteria, grade mapping).  
  - Step 3: Preview and execute (create new enrollments, set previousEnrollmentId, update status).  
  - “Requires review” and “Stream selection” (Grade 10 → 11) as part of same flow or separate screens.

- **Stream selection (Grade 10 → 11)**  
  - Per student: show eligibility by stream (PCM, PCB, PCS, Commerce, etc.); select section (next year); optional override.  
  - Backed by sections under “Grade 11” (stream-based classes) and enrollment API.

---

## 9. Migration Strategy

- **Additive only**: New columns nullable or with defaults; new tables optional (e.g. SubjectClass, StudentAcademicHistory).  
- **Backfill**: Set `Enrollment.academicYearId` from `section.gradeLevel.academicYearId` where null.  
- **Existing APIs**: Continue to return current shape; new fields included when present.  
- **UI**: Evolve existing “Academic Structure” page into “Classes & Enrollment” and add Subject Configuration, Teacher Assignment, and Promotion workflows without removing current behavior.

---

## 10. File / Route Map (suggested)

| Area              | Route / API base                         | Notes |
|-------------------|------------------------------------------|--------|
| Classes & Enrollment | `/admin/academic/structure`            | Existing; extend with year selector, create class modal, bulk enroll. |
| Subject catalog   | `/admin/academic/subjects`               | List/create/edit subjects; category, credits, requiresLab. |
| Subject–class matrix | `/admin/academic/subjects/[id]/assignments` | Class assignments and teacher allocation (ClassSchedule). |
| Teacher assignment | Same as above or `/admin/academic/sections/[id]/schedule` | Edit ClassSchedule teacher, hours, primary/assistant. |
| Promotions        | `/admin/academic/promotions`              | Preview + execute; optional stream-selection step. |
| Enrollment        | Existing move-student, section-enrollments; add “enroll student” flow that sets academicYearId, remarks. |

---

This design keeps existing APIs and schema semantics intact, adds flexible class and subject management, and supports academic years, enrollment history, and promotion workflows in an incremental way.

---

## 11. Schema Changes Applied (Additive)

The following extensions have been added to the Prisma schema. Existing data and APIs remain valid; new columns are nullable or have defaults.

| Model | Additions |
|-------|-----------|
| **GradeLevel** | `classType` enum (GRADE_BASED \| STREAM_BASED \| CUSTOM), default GRADE_BASED; `description` (String?, optional). |
| **Subject** | `category` enum (CORE \| ELECTIVE \| EXTRACURRICULAR), default CORE; `credits` (Int?); `requiresLab` (Boolean, default false); `status` (Status, default ACTIVE). |
| **ClassSchedule** | `weeklyHours` (Int?); `isPrimary` (Boolean, default true). |
| **Enrollment** | `academicYearId` (FK to AcademicYear?, optional); `promotionRemarks` (String?); `previousEnrollmentId` (String? @unique, self-relation for promotion chain). **EnrollmentStatus** enum extended with PROMOTED, RETAINED. |
| **AcademicYear** | Relation `enrollments Enrollment[]` added. |

**Migration:** From repo root run `pnpm db:push` or, for a versioned migration, `cd packages/database && npx prisma migrate dev --name academic_management_design`. Backfill `Enrollment.academicYearId` from `section.gradeLevel.academicYearId` where null if desired.
