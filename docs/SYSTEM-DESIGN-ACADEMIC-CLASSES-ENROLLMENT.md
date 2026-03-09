# System Design: Academic Management — Classes & Enrollment

This document describes the **Classes & Enrollment** module: flexible class structures, academic years, sections, and enrollment aligned with the Eduverse data model.

---

## 1. Core Entity Relationship (Current Schema)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  ACADEMIC_YEAR  │       │  GRADE_LEVEL    │       │    SECTION      │
│                 │       │  ("Class")      │       │                 │
│ • id (PK)       │◄──────┤• id (PK)        │◄──────┤• id (PK)        │
│ • name          │       │• name           │       │• name           │
│   "2024-2025"   │       │  "Grade 6"      │       │  "A", "PCM"     │
│ • startDate     │       │• academicYearId │       │• gradeLevelId   │
│ • endDate       │       │• sequence       │       │• branchId       │
│ • isCurrent     │       │• classType      │       │• maxCapacity    │
│ • status        │       │  [GRADE_BASED/  │       │• room          │
│   ACTIVE/       │       │   STREAM_BASED/  │       │• sequence      │
│   ARCHIVED      │       │   CUSTOM]        │       │• streamId?     │
└─────────────────┘       └─────────────────┘       └─────────────────┘
         ▲                         ▲                         ▲
         │                         │                         │
         └─────────────────────────┴─────────────────────────┘
                              │
                    ┌─────────────────┐
                    │   ENROLLMENT     │
                    │ (student-section)│
                    │ • studentId     │
                    │ • sectionId     │
                    │ • academicYearId│
                    │ • enrolledAt    │
                    │ • status        │
                    │   [ACTIVE/       │
                    │    TRANSFERRED_  │
                    │    WITHDRAWN/    │
                    │    GRADUATED/    │
                    │    PROMOTED]     │
                    └─────────────────┘
```

- **AcademicYear**: One per institution per year (e.g. 2024-2025). `isCurrent` marks the active year; `status` can be ACTIVE or ARCHIVED.
- **GradeLevel** ("Class" in UI): Belongs to one AcademicYear. `classType`: GRADE_BASED (e.g. Grade 6), STREAM_BASED (e.g. Grade 11 Science), CUSTOM.
- **Section**: Belongs to one GradeLevel and one Branch (school). Has `maxCapacity`, `room`, optional `streamId` (Stream within branch).
- **Enrollment**: Links a User (student) to a Section with status and optional `academicYearId`; supports promotion chain via `previousEnrollmentId`.

---

## 2. Subject & Teacher Assignment (Current Schema)

- **Subject**: Institution-level; code, name, category (CORE/ELECTIVE/EXTRACURRICULAR).
- **ClassSchedule**: Section + Subject + Teacher (User). One row per section-subject-teacher; `weeklyHours`, `isPrimary` (primary vs assistant).
- Teacher assignment is thus: Section → ClassSchedule(s) → Subject + User (teacher).

---

## 3. Implemented Features (Classes & Enrollment Menu)

### 3.1 Navigation

- **Classes & Enrollment** (`/admin/academic/classes-enrollment`): Main hub.
- **Academic Structure** (`/admin/academic/structure`): Tree view with drag-and-drop sections and students.

### 3.2 Academic Year

- **List**: GET `/api/admin/academic/years` — all years for the institution.
- **Create**: POST `/api/admin/academic/years` — body: `{ name, startDate, endDate }`.
- **Set current**: PATCH `/api/admin/academic/years/[id]` — body: `{ setCurrent: true }`.
- **Archive**: PATCH `/api/admin/academic/years/[id]` — body: `{ archive: true }`.

### 3.3 Class (GradeLevel) and Sections

- **Create class with sections**: POST `/api/admin/academic/classes` — body:  
  `{ academicYearId, name, classType?, description?, branchId, sections?: [{ name, capacity?, room? }] }`.
- **Add section**: POST `/api/admin/academic/sections` — body:  
  `{ gradeLevelId, branchId, name, capacity?, room? }`.

### 3.4 Classes & Enrollment Data

- **GET** `/api/admin/academic/classes-enrollment?academicYearId=`  
  Returns: `year`, `stats` (totalStudents, classCount, sectionCount), `gradeLevels` with nested `sections` (enrolled count, capacity, room, teacher, schedules).

### 3.5 UI (Classes & Enrollment Page)

- **Breadcrumb**: Eduverse › Academic Management › Classes & Enrollment.
- **Academic year bar**: Dropdown to select year, [+ New year], [Set as current], [Archive year], and stats (students, classes, sections).
- **Class structure panel**: List of classes (grade levels) with total enrolled per class; link to “View full structure (drag & drop)”.
- **Quick actions**: Create class, Add section (→ Structure), Bulk enroll students (→ Users), Process promotions (→ Structure), Configure streams (→ Schools).
- **Classes & sections list**: Expandable list of classes; each expands to sections with enrolled/capacity, View / Edit / Settings.
- **Create class modal**: Class name, academic year, branch (school), type (Grade-based / Stream-based / Custom), description; repeatable section blocks (name, capacity, room).
- **New academic year modal**: Name, start date, end date.

---

## 4. Enrollment and Promotion (Existing)

- **Section enrollments**: GET `/api/admin/academic/section-enrollments?sectionId=` (with optional `limit`, `cursor`).
- **Move student**: POST `/api/admin/academic/move-student` — body: `{ studentId, fromSectionId, toSectionId }`.
- **Close previous year**: POST `/api/admin/academic/close-previous-year` — withdraws ACTIVE enrollments in sections of non-current years.
- **Reorder sections**: PATCH `/api/admin/academic/reorder-sections` — body: `{ gradeLevelId, sectionIds }`.

---

## 5. Possible Extensions (Not Yet Implemented)

- **Subject configuration dashboard**: Subject catalog per institution; assign subjects to classes/sections; teacher allocation per subject-class (e.g. primary/assistant).
- **End-of-year promotion workflow**: Multi-step UI (review year, configure rules, grade mapping, execute promotions) and optional stream selection for Grade 10 → 11.
- **Stream selection interface**: Per-student eligibility and stream choice (e.g. PCM / PCB / PCS / Commerce) with optional override.
- **Create class**: Optional “Configure subjects” per section (link to subject assignment).
- **Student enrollment stepper**: Dedicated flow “Enroll student” with step: Academic placement (year → class → section, capacity, enrollment date, notes).

These can be added on top of the current APIs and Classes & Enrollment UI without schema changes.

---

## 6. Data Model Summary (Reference)

| Entity            | Key fields                                                                 |
|-------------------|----------------------------------------------------------------------------|
| AcademicYear      | id, name, startDate, endDate, isCurrent, status                           |
| GradeLevel (Class)| id, name, academicYearId, sequence, classType, description               |
| Section           | id, gradeLevelId, branchId, name, maxCapacity, room, sequence, streamId?  |
| Enrollment        | id, studentId, sectionId, academicYearId?, status, enrolledAt, previousEnrollmentId |
| Subject           | id, institutionId, code, name, category, credits, status                 |
| ClassSchedule     | id, sectionId, subjectId, teacherId, weeklyHours, isPrimary              |

---

This design keeps the existing Prisma schema and adds the Classes & Enrollment hub, academic year management, create-class (with sections), and list/expand UI as specified.
