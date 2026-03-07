EDUVERSE CODE: ENTERPRISE REQUIREMENTS SPECIFICATION
Version 1.0 | Implementation Document for Cursor AI
SECTION 1: EXECUTIVE DIRECTIVES
1.1 Project Identity
plain
Copy
PROJECT: Eduverse Code - Institutional Learning Management System
TYPE: Full-Stack Web Application (SaaS)
ARCHITECTURE: Multi-tenant, Microservices-ready, Real-time
TARGET: K-12 Schools, Districts, Coding Academies
TIMELINE: MVP 12 weeks, Full Platform 24 weeks
1.2 Core Mandate
Build a progressive coding education platform with integrated school management. The system must transition students from visual block coding (ages 6) to professional programming (18+), while providing comprehensive administrative tools for institutions.
SECTION 2: TECHNICAL ARCHITECTURE
2.1 Stack Requirements (Non-Negotiable)
Table
Layer	Technology	Justification
Frontend	React 18 + TypeScript 5.0	Type safety, component reusability
State Management	Zustand + TanStack Query	Server state separation, caching
Styling	Tailwind CSS 3.4	Rapid UI development, design system
UI Components	Radix UI primitives	Accessibility, unstyled flexibility
Animations	Framer Motion	Complex transitions, gesture support
Backend	Node.js 20 + Express	JavaScript ecosystem consistency
API	GraphQL (Apollo) + tRPC	Type-safe APIs, efficient data fetching
Database	PostgreSQL 15 (primary) + Redis	ACID compliance, real-time sessions
ORM	Prisma 5	Type-safe database operations
Auth	NextAuth.js + JWT	Multi-provider SSO support
Real-time	Socket.io	WebSocket fallbacks, room management
File Storage	AWS S3 + CloudFront	Scalable asset delivery
Code Execution	Docker + Judge0 API	Sandboxed, multi-language support
Search	Meilisearch	Instant search, typo tolerance
Monitoring	Sentry + LogRocket	Error tracking, session replay
2.2 Monorepo Structure
plain
Copy
eduverse-code/
├── apps/
│   ├── web/                    # Next.js 14 (App Router)
│   ├── api/                    # Express GraphQL server
│   └── admin/                  # Vite + React admin dashboard
├── packages/
│   ├── ui/                     # Shared component library
│   ├── config/                 # Tailwind, ESLint configs
│   ├── types/                  # Global TypeScript definitions
│   ├── utils/                  # Shared utilities
│   └── database/               # Prisma schema + migrations
├── docker-compose.yml          # Local development stack
└── turbo.json                  # Build pipeline orchestration
SECTION 3: DATABASE SCHEMA (PRISMA)
3.1 Core Schema Definition
prisma
Copy
// schema.prisma - Complete data model

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ==================== MULTI-TENANCY ====================

model Institution {
  id            String    @id @default(cuid())
  name          String
  slug          String    @unique
  logo          String?
  primaryColor  String    @default("#6366f1")
  tier          Tier      @default(FREE)
  status        Status    @default(ACTIVE)
  settings      Json      @default("{}")
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  branches      Branch[]
  users         User[]
  roles         Role[]
  academicYears AcademicYear[]
  subjects      Subject[]
  competitions  Competition[]
  
  @@map("institutions")
}

enum Tier { FREE BASIC PREMIUM ENTERPRISE }
enum Status { ACTIVE SUSPENDED ARCHIVED }

model Branch {
  id            String   @id @default(cuid())
  institutionId String
  name          String
  location      String?
  timezone      String   @default("UTC")
  settings      Json     @default("{}")
  
  institution   Institution @relation(fields: [institutionId], references: [id])
  sections      Section[]
  
  @@unique([institutionId, name])
  @@map("branches")
}

// ==================== USER MANAGEMENT & RBAC ====================

model User {
  id                String   @id @default(cuid())
  institutionId     String
  email             String
  emailVerified     DateTime?
  password          String?  // Nullable for SSO-only
  profile           Json     // {firstName, lastName, avatar, dateOfBirth, etc}
  status            UserStatus @default(PENDING)
  lastLoginAt       DateTime?
  createdAt         DateTime   @default(now())
  updatedAt         DateTime   @updatedAt

  institution       Institution @relation(fields: [institutionId], references: [id])
  userRoles         UserRole[]
  enrollments       Enrollment[]
  taughtClasses     ClassSchedule[]
  projects          Project[]
  competitionEntries CompetitionEntry[]
  guardians         GuardianStudent[]
  auditLogs         AuditLog[]
  
  @@unique([institutionId, email])
  @@map("users")
}

enum UserStatus { ACTIVE PENDING SUSPENDED ARCHIVED }

model Role {
  id            String   @id @default(cuid())
  institutionId String
  name          String   // "School Admin", "Teacher", "Student"
  isSystemRole  Boolean  @default(false)
  permissions   Json     // [{resource: "users", actions: ["read", "update"], scope: "assigned"}]
  hierarchyLevel Int     // 1=Super Admin, 10=Student
  
  institution   Institution @relation(fields: [institutionId], references: [id])
  userRoles     UserRole[]
  
  @@unique([institutionId, name])
  @@map("roles")
}

model UserRole {
  id          String    @id @default(cuid())
  userId      String
  roleId      String
  assignedBy  String?
  validFrom   DateTime  @default(now())
  validUntil  DateTime?
  context     Json?     // {gradeIds: ["1","2"], subjectIds: ["CS101"]}
  
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  role        Role      @relation(fields: [roleId], references: [id])
  
  @@map("user_roles")
}

// ==================== ACADEMIC STRUCTURE ====================

model AcademicYear {
  id            String   @id @default(cuid())
  institutionId String
  name          String   // "2024-2025"
  startDate     DateTime
  endDate       DateTime
  isCurrent     Boolean  @default(false)
  status        Status   @default(ACTIVE)
  
  institution   Institution @relation(fields: [institutionId], references: [id])
  gradeLevels   GradeLevel[]
  
  @@unique([institutionId, name])
  @@map("academic_years")
}

model GradeLevel {
  id              String   @id @default(cuid())
  academicYearId  String
  name            String   // "Grade 7"
  sequence        Int      // 7
  
  academicYear    AcademicYear @relation(fields: [academicYearId], references: [id])
  sections        Section[]
  curriculum      CurriculumItem[]
  
  @@map("grade_levels")
}

model Section {
  id            String   @id @default(cuid())
  gradeLevelId  String
  branchId      String
  name          String   // "A", "B", "Red"
  room          String?
  maxCapacity   Int      @default(30)
  homeroomTeacherId String?
  
  gradeLevel    GradeLevel @relation(fields: [gradeLevelId], references: [id])
  branch        Branch     @relation(fields: [branchId], references: [id])
  schedules     ClassSchedule[]
  enrollments   Enrollment[]
  
  @@unique([gradeLevelId, branchId, name])
  @@map("sections")
}

model Subject {
  id            String   @id @default(cuid())
  institutionId String
  code          String   // "CS-101"
  name          String   // "Introduction to Programming"
  description   String?
  gradeRange    Json     // {min: 3, max: 5}
  prerequisites Json?    // [{subjectId: "CS-100", minGrade: "B"}]
  standards     Json?    // CSTA, ISTE alignment
  tools         String[] // ["scratch", "blockly"]
  
  institution   Institution @relation(fields: [institutionId], references: [id])
  schedules     ClassSchedule[]
  curriculum    CurriculumItem[]
  
  @@unique([institutionId, code])
  @@map("subjects")
}

model ClassSchedule {
  id          String   @id @default(cuid())
  sectionId   String
  subjectId   String
  teacherId   String
  schedule    Json     // {days: ["Mon","Wed"], startTime: "10:00", endTime: "11:30"}
  room        String?
  status      Status   @default(ACTIVE)
  
  section     Section  @relation(fields: [sectionId], references: [id])
  subject     Subject  @relation(fields: [subjectId], references: [id])
  teacher     User     @relation(fields: [teacherId], references: [id])
  assignments Assignment[]
  
  @@map("class_schedules")
}

model Enrollment {
  id          String   @id @default(cuid())
  studentId   String
  sectionId   String
  status      EnrollmentStatus @default(ACTIVE)
  enrolledAt  DateTime @default(now())
  withdrawnAt DateTime?
  
  student     User     @relation(fields: [studentId], references: [id])
  section     Section  @relation(fields: [sectionId], references: [id])
  
  @@unique([studentId, sectionId])
  @@map("enrollments")
}

enum EnrollmentStatus { ACTIVE TRANSFERRED_WITHDRAWN GRADUATED }

// ==================== CURRICULUM & CONTENT ====================

model CurriculumItem {
  id            String   @id @default(cuid())
  gradeLevelId  String?
  subjectId     String?
  sequence      Int
  title         String
  description   String?
  learningObjectives Json[]
  estimatedHours Int
  resources     Json[]   // [{type: "video", url: "...", title: "..."}]
  
  gradeLevel    GradeLevel? @relation(fields: [gradeLevelId], references: [id])
  subject       Subject?    @relation(fields: [subjectId], references: [id])
  
  @@map("curriculum_items")
}

// ==================== CODING PROJECTS ====================

model Project {
  id            String   @id @default(cuid())
  studentId     String
  title         String
  description   String?
  type          ProjectType // SCRATCH, PYTHON, WEB, ROBOTICS
  visibility    Visibility  @default(PRIVATE)
  content       Json        // Code, blocks, assets metadata
  thumbnail     String?
  forkedFromId  String?
  status        ProjectStatus @default(DRAFT)
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
  
  student       User        @relation(fields: [studentId], references: [id])
  forkedFrom    Project?    @relation("Forks", fields: [forkedFromId], references: [id])
  forks         Project[]   @relation("Forks")
  submissions   Submission[]
  
  @@map("projects")
}

enum ProjectType { SCRATCH BLOCKLY PYTHON JAVASCRIPT JAVA CPP ROBOTICS }
enum Visibility { PRIVATE CLASS GRADE SCHOOL DISTRICT PUBLIC }
enum ProjectStatus { DRAFT PUBLISHED ARCHIVED }

// ==================== ASSIGNMENTS & GRADING ====================

model Assignment {
  id              String   @id @default(cuid())
  scheduleId      String
  title           String
  description     String?
  type            AssignmentType // PROJECT, QUIZ, CHALLENGE
  dueDate         DateTime?
  rubric          Json?    // [{criteria: "Functionality", points: 50, levels: {...}}]
  starterCode     Json?    // Template project data
  autoTestCases   Json?    // For auto-grading
  maxPoints       Int      @default(100)
  allowLateSubmit Boolean  @default(false)
  
  schedule        ClassSchedule @relation(fields: [scheduleId], references: [id])
  submissions     Submission[]
  
  @@map("assignments")
}

enum AssignmentType { PROJECT CODING_CHALLENGE QUIZ PEER_REVIEW }

model Submission {
  id            String   @id @default(cuid())
  assignmentId  String
  studentId     String
  projectId     String?
  status        SubmissionStatus @default(PENDING)
  submittedAt   DateTime?
  content       Json?    // Student response data
  autoScore     Int?
  teacherScore  Int?
  feedback      String?
  gradedBy      String?
  gradedAt      DateTime?
  
  assignment    Assignment @relation(fields: [assignmentId], references: [id])
  project       Project?   @relation(fields: [projectId], references: [id])
  
  @@unique([assignmentId, studentId])
  @@map("submissions")
}

enum SubmissionStatus { PENDING SUBMITTED GRADED RETURNED LATE }

// ==================== COMPETITIONS ====================

model Competition {
  id            String   @id @default(cuid())
  institutionId String
  creatorId     String
  title         String
  description   String?
  type          CompetitionType
  scope         CompetitionScope
  status        CompetitionStatus @default(DRAFT)
  startDate     DateTime
  endDate       DateTime
  rules         Json?
  maxParticipants Int?
  teamSize      Int      @default(1)
  
  institution   Institution @relation(fields: [institutionId], references: [id])
  entries       CompetitionEntry[]
  
  @@map("competitions")
}

enum CompetitionType { CODE_GOLF GAME_JAM HACKATHON ALGORITHM_BATTLE }
enum CompetitionScope { CLASS GRADE SCHOOL DISTRICT GLOBAL }
enum CompetitionStatus { DRAFT OPEN IN_PROGRESS JUDGING CLOSED }

model CompetitionEntry {
  id            String   @id @default(cuid())
  competitionId String
  studentId     String
  teamId        String?
  projectId     String?
  submittedAt   DateTime?
  score         Int?
  rank          Int?
  feedback      String?
  
  competition   Competition @relation(fields: [competitionId], references: [id])
  student       User        @relation(fields: [studentId], references: [id])
  
  @@unique([competitionId, studentId])
  @@map("competition_entries")
}

// ==================== PRIVACY & CONSENT ====================

model PrivacySetting {
  id                    String   @id @default(cuid())
  userId                String   @unique
  defaultProjectVisibility Visibility @default(PRIVATE)
  parentalConsents      Json     // {social: true, public: false, data: true, approvedAt: "..."}
  leaderboardVisibility String   @default("USERNAME") // ANONYMOUS, INITIALS, USERNAME, REAL_NAME
  allowPeerMessaging    Boolean  @default(false)
  allowPortfolioPublic  Boolean  @default(false)
  
  @@map("privacy_settings")
}

// ==================== AUDIT & COMPLIANCE ====================

model AuditLog {
  id          String   @id @default(cuid())
  userId      String?
  action      String   // "USER_VIEWED", "GRADE_MODIFIED", "PROJECT_DELETED"
  resource    String   // "Student", "Project", "Grade"
  resourceId  String?
  details     Json?    // Before/after values, reason
  ipAddress   String?
  userAgent   String?
  createdAt   DateTime @default(now())
  
  user        User?    @relation(fields: [userId], references: [id])
  
  @@index([userId, createdAt])
  @@index([action, createdAt])
  @@map("audit_logs")
}

// Junction table for guardians
model GuardianStudent {
  id          String @id @default(cuid())
  guardianId  String
  studentId   String
  relationship String // "PARENT", "GUARDIAN"
  isPrimary   Boolean @default(false)
  canViewGrades Boolean @default(true)
  canViewPortfolio Boolean @default(true)
  canCommunicate Boolean @default(true)
  
  guardian    User   @relation("GuardianToStudent", fields: [guardianId], references: [id])
  student     User   @relation("StudentToGuardian", fields: [studentId], references: [id])
  
  @@unique([guardianId, studentId])
  @@map("guardian_students")
}
SECTION 4: API SPECIFICATIONS
4.1 GraphQL Schema (Core Operations)
graphql
Copy
# schema.graphql

type Institution {
  id: ID!
  name: String!
  slug: String!
  branches: [Branch!]!
  users(role: RoleFilter): [User!]!
  currentAcademicYear: AcademicYear
}

type User {
  id: ID!
  email: String!
  profile: UserProfile!
  roles: [UserRole!]!
  permissions: [Permission!]! # Computed effective permissions
  enrollments: [Enrollment!]!
  can(action: String!, resource: String!): Boolean!
}

type Permission {
  resource: String!
  actions: [String!]!
  scope: String!
  conditions: JSON
}

input CreateUserInput {
  email: String!
  profile: UserProfileInput!
  roleIds: [ID!]!
  sendWelcomeEmail: Boolean
}

type Mutation {
  # User Management
  createUser(input: CreateUserInput!): User!
  updateUser(id: ID!, input: UpdateUserInput!): User!
  deleteUser(id: ID!): Boolean!
  bulkImportUsers(file: Upload!, role: String!): BulkImportResult!
  
  # Academic Structure
  createAcademicYear(input: CreateAcademicYearInput!): AcademicYear!
  createSection(input: CreateSectionInput!): Section!
  assignTeacher(scheduleId: ID!, teacherId: ID!): ClassSchedule!
  enrollStudent(sectionId: ID!, studentId: ID!): Enrollment!
  
  # RBAC
  createRole(input: CreateRoleInput!): Role!
  updateRolePermissions(roleId: ID!, permissions: [PermissionInput!]!): Role!
  
  # Projects & Privacy
  createProject(input: CreateProjectInput!): Project!
  updateProjectVisibility(id: ID!, visibility: Visibility!): Project!
  forkProject(id: ID!): Project!
  
  # Competitions
  createCompetition(input: CreateCompetitionInput!): Competition!
  submitCompetitionEntry(competitionId: ID!, projectId: ID!): CompetitionEntry!
  judgeEntry(entryId: ID!, score: Int!, feedback: String): CompetitionEntry!
}

type Query {
  # Admin Dashboard
  institutionStats: InstitutionStats!
  recentActivity(limit: Int): [ActivityLog!]!
  pendingApprovals: [PendingAction!]!
  
  # User Management
  users(
    filter: UserFilter
    pagination: PaginationInput
  ): UserConnection!
  
  user(id: ID!): User
  
  # Academic
  sections(
    gradeId: ID
    branchId: ID
    teacherId: ID
  ): [Section!]!
  
  section(id: ID!): Section
  
  # Projects with privacy checks
  projects(
    visibility: Visibility
    studentId: ID
    viewerId: ID # For permission checking
  ): [Project!]!
  
  # Competitions
  competitions(scope: CompetitionScope, status: CompetitionStatus): [Competition!]!
  leaderboard(metric: LeaderboardMetric!, scope: LeaderboardScope!, timeframe: Timeframe!): [LeaderboardEntry!]!
  
  # RBAC
  roles: [Role!]!
  auditLogs(filter: AuditFilter): [AuditLog!]!
}
4.2 REST Endpoints (For File Operations & Real-time)
plain
Copy
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
DELETE /api/v1/auth/logout

POST   /api/v1/files/upload              # Multipart form data
GET    /api/v1/files/:id/download

POST   /api/v1/execute/code              # Code execution sandbox
GET    /api/v1/execute/status/:jobId

WebSocket /ws/classroom/:classId        # Real-time collaboration
WebSocket /ws/notifications/:userId     # Push notifications
SECTION 5: COMPONENT SPECIFICATIONS
5.1 Admin Dashboard Module
Page: /admin/dashboard
Layout Structure:
plain
Copy
┌─────────────────────────────────────────────────────────────┐
│  LOGO    Search...    🔔 👤 Admin Name ▼                    │
├──────────┬──────────────────────────────────────────────────┤
│          │  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │
│ DASHBOARD│  │Students│ │Teachers│ │ Classes│ │Pending │    │
│ USERS    │  │  1,247 │ │   48   │ │   56   │ │   12   │    │
│ ACADEMIC │  └────────┘ └────────┘ └────────┘ └────────┘    │
│ COMPETE  │                                                  │
│ REPORTS  │  [Quick Actions Bar]                             │
│ SETTINGS │  [Add Teacher] [Create Class] [Send Notice]      │
│          │                                                  │
│          │  ┌──────────────────┐  ┌──────────────────┐     │
│          │  │   Activity Feed  │  │   Alerts Panel   │     │
│          │  │   (scrollable)   │  │                  │     │
│          │  └──────────────────┘  └──────────────────┘     │
└──────────┴──────────────────────────────────────────────────┘
Functional Requirements:
Stats Cards
Real-time counts with trend indicators (+5% vs last week)
Click to drill down to respective management pages
Skeleton loading states
Quick Actions
Modal-based workflows, no page navigation
Smart defaults based on time of day/semester
Recent templates for repeated actions
Activity Feed
Infinite scroll, 20 items per load
Filter by: Enrollments, Grades, Projects, System
Action buttons on each item (View, Approve, Dismiss)
Alerts Panel
Priority: Critical > Warning > Info
Auto-dismiss after resolution
Types: Overcapacity, Unassigned, Pending Approvals, License Limits
Page: /admin/users
Data Table Specifications:
Table
Feature	Implementation
Pagination	Cursor-based, 50 rows default
Sorting	Multi-column, client + server
Filtering	Role (multi-select), Status, Search (debounced 300ms)
Row Selection	Checkbox, bulk actions bar appears
Columns	Avatar+Name, Email, Role badges, Classes count, Status dot, Last active, Actions menu
Actions	Edit (drawer), View Profile, Impersonate, Reset Password, Deactivate
Bulk Actions:
Export to CSV (respects current filters)
Send Message (opens compose modal with variables)
Change Role (with confirmation)
Deactivate (soft delete with reason)
Add User Modal (Stepper):
plain
Copy
Step 1: Basic Info
  - First Name*, Last Name*, Email*, Phone
  - Auto-generated username from email
  
Step 2: Role Assignment
  - Role selector with description tooltip
  - Permission preview panel (read-only)
  - Conditional: If Teacher → show Subject expertise
  
Step 3: Class Assignment (optional)
  - Multi-select with search
  - Visual schedule conflict checker
  - "Assign later" checkbox
  
Step 4: Review & Submit
  - Summary card
  - "Send welcome email" toggle (default: true)
Page: /admin/academic/structure
Tree View Component:
plain
Copy
Grade 7 ▼                                    [+ Add Section]
├── Section A (28/30) ● Ms. Sarah Chen       [Edit] [View]
│   └── CS-101: Mon/Wed 10:00 AM
│   └── Math: Tue/Thu 11:00 AM
├── Section B (26/30) ⚠️ UNASSIGNED          [Assign Teacher]
└── Section C (30/30) ● Mr. Mike Ross        [Edit]

Grade 8 ▶ (3 sections)
Visual Indicators:
● Fully staffed
⚠️ Missing teacher or overcapacity
🔄 Shared teacher (hover shows other assignments)
Drag-Drop Operations:
Move student between sections (with enrollment history preservation)
Reorder sections within grade
Bulk move with conflict resolution UI
5.2 RBAC Management Interface
Component: PermissionMatrix
TypeScript
Copy
interface PermissionMatrixProps {
  role: Role;
  onChange: (permissions: Permission[]) => void;
  readOnly?: boolean;
}

// Grid layout:
// Rows: Resources (Users, Classes, Projects, Grades, Settings)
// Columns: Actions (Create, Read, Update, Delete)
// Cells: Checkbox with scope selector (All / Assigned / None)
Features:
Visual diff highlighting (changes vs saved)
"Copy from Role" dropdown
Permission conflict warnings (e.g., can delete but not read)
JSON editor toggle for advanced users
5.3 Student Coding IDE
Component: CodeWorkspace
Layout:
plain
Copy
┌─────────────────────────────────────────────────────────────┐
│  File Explorer | Run ▶ | Debug | Share | Settings | 👤      │
├──────────┬──────────────────────────────┬───────────────────┤
│          │                              │                   │
│ PROJECT  │                              │   PREVIEW /       │
│   ▼      │      CODE EDITOR             │   OUTPUT          │
│ sprite1  │      (Monaco/Blockly)        │                   │
│ sprite2  │                              │   [Live View]     │
│ main.js  │                              │                   │
│          │                              │                   │
├──────────┤                              ├───────────────────┤
│ ASSETS   │                              │   CONSOLE /       │
│ [+]      │                              │   DEBUG INFO      │
│          │                              │                   │
└──────────┴──────────────────────────────┴───────────────────┘
Mode Switching:
Ages 6-8: Full-screen blocks, no file explorer
Ages 9-11: Blocks default, "See Code" button reveals JS
Ages 12+: Text default, blocks available as "Visual Help"
Ages 15+: Full IDE, terminal access, Git integration
Collaboration Features:
Cursor presence (colored cursors with names)
Follow mode (view jumps to teacher's location)
Audio/video toggle for pair programming
Conflict resolution for simultaneous edits
5.4 Competition Module
Component: CompetitionArena
States:
Registration: Countdown timer, rules, eligibility check
Active: Problem description, code editor, test cases, submit button
Judging: Progress bar, queue position, preliminary results
Results: Leaderboard, solution analysis, feedback
Leaderboard Types:
Real-time: Updates every 10s during competition
Final: Verified results with anti-cheat analysis
Historical: All-time, semester, monthly filters
SECTION 6: BUSINESS LOGIC RULES
6.1 Privacy Enforcement Engine
TypeScript
Copy
// Pseudocode for access control

function canViewProject(viewer: User, project: Project): boolean {
  // Owner always has access
  if (viewer.id === project.studentId) return true;
  
  // Check visibility level
  switch(project.visibility) {
    case 'PRIVATE':
      // Only teachers of that student
      return viewer.isTeacherOf(project.studentId);
      
    case 'CLASS':
      // Same class members + teachers
      const studentClass = project.student.getCurrentClass();
      return viewer.isInClass(studentClass) || viewer.isTeacherOfClass(studentClass);
      
    case 'SCHOOL':
      // Same institution
      return viewer.institutionId === project.student.institutionId;
      
    case 'PUBLIC':
      // Check parental consent
      const consent = project.student.getPrivacySettings();
      return consent.allowPortfolioPublic && consent.parentalConsents.public;
  }
}

function getLeaderboardDisplayName(student: User, viewer: User): string {
  const settings = student.privacySettings;
  
  // Viewer is self or guardian
  if (viewer.id === student.id || viewer.isGuardianOf(student)) {
    return student.profile.fullName;
  }
  
  switch(settings.leaderboardVisibility) {
    case 'ANONYMOUS': return 'Coder #' + student.id.slice(-4);
    case 'INITIALS': return student.profile.initials;
    case 'USERNAME': return student.profile.username;
    case 'REAL_NAME': return student.profile.fullName; // Requires age > 13 + consent
  }
}
6.2 Enrollment Rules
Student cannot be enrolled in two sections of same grade simultaneously
Max capacity enforcement with waitlist support
Transfer history preservation (audit trail)
Auto-unenroll from previous year on new academic year start
6.3 Grading Workflow
plain
Copy
Student submits → Auto-grade (if test cases) → Teacher review queue → 
Teacher grades/feedback → Student views → Request regrade (optional) → 
Teacher updates → Finalized
SECTION 7: REAL-TIME FEATURES
7.1 Classroom Session
TypeScript
Copy
// Socket.io events

// Teacher initiates
socket.emit('classroom:start', { classScheduleId: 'cs101-a' });

// Student joins
socket.emit('classroom:join', { code: 'ABC123' });

// Real-time sync
socket.on('code:update', ({ userId, fileId, changes, cursorPosition }) => {
  // Apply operational transform
});

// Teacher controls
socket.emit('teacher:spotlight', { studentId: 'xyz' }); // Broadcast student screen
socket.emit('teacher:freeze', { duration: 300 }); // Lock all student editors
socket.emit('teacher:push-code', { fileId, content }); // Distribute starter code
7.2 Notifications
Table
Event	Recipients	Channels
Assignment posted	Students in class	In-app, Email
Grade published	Student + Parents	In-app, Email, SMS
Competition starting	Registered participants	Push, Email
Project featured	Student	In-app, Email
Account approval needed	Admins	In-app, Email, Slack
SECTION 8: IMPLEMENTATION ROADMAP
Phase 1: Foundation (Weeks 1-4)
[ ] Database schema + migrations
[ ] Authentication system (SSO ready)
[ ] Basic RBAC (Admin, Teacher, Student)
[ ] User management CRUD
[ ] Academic structure (Grades, Sections)
Phase 2: Core Learning (Weeks 5-8)
[ ] Scratch/Blockly integration
[ ] Project storage & versioning
[ ] Basic classroom features
[ ] Assignment workflow
[ ] Parent portal (view-only)
Phase 3: Advanced Features (Weeks 9-12)
[ ] Code execution sandbox
[ ] Real-time collaboration
[ ] Competition system
[ ] Analytics dashboard
[ ] Mobile responsiveness
Phase 4: Enterprise (Weeks 13-16)
[ ] Advanced RBAC builder
[ ] Multi-branch support
[ ] API integrations (LMS, SIS)
[ ] Data export/backup
[ ] Compliance auditing
SECTION 9: CURSOR PROMPTS (READY TO EXECUTE)
Prompt 1: Database Setup
plain
Copy
Initialize the Eduverse Code project with the complete Prisma schema provided in Section 3. 

1. Set up PostgreSQL with Docker Compose
2. Configure Prisma with the schema including all models: Institution, User, Role, AcademicYear, GradeLevel, Section, Subject, ClassSchedule, Enrollment, Project, Assignment, Competition, etc.
3. Generate and run initial migrations
4. Create seed data: 1 institution, 2 branches, 3 grade levels (6,7,8), 6 sections, 10 users (1 admin, 3 teachers, 6 students), 2 subjects (CS-101, CS-102)
5. Set up Prisma Client singleton with extension for soft delete middleware

Output: Working database with seeded data and connection utilities.
Prompt 2: Authentication & RBAC
plain
Copy
Build the authentication and RBAC system for Eduverse Code.

1. Implement NextAuth.js with credentials provider and JWT strategy
2. Create login page with institution slug subdomain detection (acme.eduverse.local)
3. Build middleware for route protection based on permissions
4. Implement permission checking utilities:
   - checkPermission(user, resource, action, context)
   - requirePermission() HOC for components
   - usePermission() hook
5. Create RoleManagement page with permission matrix UI
6. Build UserTable with role assignment dropdown

Test: Admin can create teacher, teacher cannot access admin pages.
Prompt 3: Admin Dashboard
plain
Copy
Create the School Administrator Dashboard as specified in Section 5.1.

1. Build layout with collapsible sidebar navigation
2. Implement Dashboard page with:
   - 4 stat cards (Students, Teachers, Classes, Pending) with trend indicators
   - Quick action buttons opening modals
   - Activity feed (mock data)
   - Alerts panel with priority colors
3. Build Users management page with:
   - Data table with sorting, filtering, pagination
   - Bulk action toolbar
   - Add User stepper modal (4 steps)
   - Edit user drawer
4. Implement Academic Structure tree view with:
   - Expandable grade levels
   - Section cards with teacher assignment
   - Visual status indicators
   - Drag-drop for student moves

Use TanStack Table, Radix UI, Tailwind CSS. All TypeScript.
Prompt 4: Student IDE
plain
Copy
Build the progressive code editor for students (Section 5.3).

1. Create CodeWorkspace component with:
   - Resizable panels (react-resizable-panels)
   - File explorer sidebar
   - Editor area supporting:
     * Blockly for blocks mode (google/blockly)
     * Monaco Editor for text mode
     * Smooth transition between modes
   - Live preview panel (iframe sandbox)
   - Console output panel
2. Implement mode switching based on user age/profile
3. Add real-time collaboration cursors (simulated with mock data)
4. Create project save/load with version history
5. Build visibility selector (Private/Class/School/Public) with privacy warnings

Test: Toggle between block and text mode, code translates both ways.
Prompt 5: Competition System
plain
Copy
Implement the competition and leaderboard system.

1. Create competition list page with filters (scope, status, type)
2. Build competition detail page with:
   - Registration flow
   - Rules and eligibility check
   - Countdown timer
3. Implement CompetitionArena:
   - Problem description panel
   - Code editor with language selector
   - Test case runner with visual feedback
   - Submit button with confirmation
4. Build Leaderboard component:
   - Multiple metrics (XP, Problems Solved, Competition Wins)
   - Timeframe filters (Week, Month, All Time)
   - Privacy-aware name display (respect user settings)
   - Top 3 podium + scrollable list
5. Create judging interface for teachers

Use Framer Motion for smooth transitions and animations.
Final Integration Prompt
plain
Copy
Integrate all modules into a cohesive application.

1. Set up Next.js 14 with App Router structure:
   - /(admin)/admin/* for admin routes
   - /(student)/learn/* for student routes
   - /(auth)/login, /register
   - API routes for GraphQL and REST

2. Implement navigation between modules based on role
3. Add global search (Command+K) using Meilisearch mock
4. Create notification system with real-time indicator
5. Build settings pages for profile, privacy, and preferences
6. Add error boundaries and loading states throughout
7. Implement dark mode toggle with system preference detection

Final output should be a runnable application with:
- Admin can log in, create teacher, create class, assign teacher
- Teacher can create assignment, view student progress
- Student can code project, submit assignment, join competition
- Parent can view child progress (read-only)
- All privacy rules enforced