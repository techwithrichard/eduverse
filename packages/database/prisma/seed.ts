/**
 * Eduverse seed - requirements: 1 institution, 2 branches, 3 grade levels (6,7,8),
 * 6 sections, 10 users (1 admin, 3 teachers, 6 students), 2 subjects (CS-101, CS-102).
 * Run: pnpm db:seed (from repo root)
 */
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEFAULT_PASSWORD = "EduverseDemo1!";

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

async function main() {
  const msg = await trySeed();
  if (msg) {
    console.warn(msg);
    process.exit(0);
    return;
  }
}

async function trySeed(): Promise<string | null> {
  try {
    const existing = await prisma.institution.count();
    if (existing > 0) {
      console.log("Database already seeded (institutions exist). Skipping.");
      return null;
    }
  } catch (e: unknown) {
    const errMsg = String((e as Error)?.message ?? e);
    if (
      errMsg.includes("Authentication failed") ||
      errMsg.includes("ECONNREFUSED") ||
      errMsg.includes("P1001")
    ) {
      return "Database not available (start Docker and run db:push first). Skipping seed.";
    }
    throw e;
  }

  const hashedPassword = await hashPassword(DEFAULT_PASSWORD);
  const now = new Date();

  // 1. Institution
  const institution = await prisma.institution.create({
    data: {
      name: "Eduverse Demo School",
      slug: "demo-eduverse",
      primaryColor: "#6366f1",
      tier: "BASIC",
      status: "ACTIVE",
      settings: {},
    },
  });

  // 2. Branches
  const [branch1, branch2] = await Promise.all([
    prisma.branch.create({
      data: {
        institutionId: institution.id,
        name: "Main Campus",
        location: "123 Education Way",
        timezone: "America/New_York",
        settings: {},
      },
    }),
    prisma.branch.create({
      data: {
        institutionId: institution.id,
        name: "North Campus",
        location: "456 Learning Ave",
        timezone: "America/New_York",
        settings: {},
      },
    }),
  ]);

  // 3. Roles (School Admin, Teacher, Student) – requirements Section 3
  const [roleAdmin, roleTeacher, roleStudent] = await Promise.all([
    prisma.role.create({
      data: {
        institutionId: institution.id,
        name: "School Admin",
        isSystemRole: true,
        hierarchyLevel: 1,
        permissions: [
          { resource: "users", actions: ["create", "read", "update", "delete"], scope: "all" },
          { resource: "classes", actions: ["create", "read", "update", "delete"], scope: "all" },
          { resource: "settings", actions: ["read", "update"], scope: "all" },
        ],
      },
    }),
    prisma.role.create({
      data: {
        institutionId: institution.id,
        name: "Teacher",
        isSystemRole: true,
        hierarchyLevel: 5,
        permissions: [
          { resource: "users", actions: ["read"], scope: "assigned" },
          { resource: "classes", actions: ["read", "update"], scope: "assigned" },
          { resource: "assignments", actions: ["create", "read", "update", "delete"], scope: "assigned" },
          { resource: "grades", actions: ["read", "update"], scope: "assigned" },
        ],
      },
    }),
    prisma.role.create({
      data: {
        institutionId: institution.id,
        name: "Student",
        isSystemRole: true,
        hierarchyLevel: 10,
        permissions: [
          { resource: "projects", actions: ["create", "read", "update", "delete"], scope: "own" },
          { resource: "assignments", actions: ["read"], scope: "assigned" },
          { resource: "grades", actions: ["read"], scope: "own" },
        ],
      },
    }),
  ]);

  // 4. Academic year + 3 grade levels (6, 7, 8)
  const startDate = new Date("2024-09-01");
  const endDate = new Date("2025-06-30");
  const academicYear = await prisma.academicYear.create({
    data: {
      institutionId: institution.id,
      name: "2024-2025",
      startDate,
      endDate,
      isCurrent: true,
      status: "ACTIVE",
    },
  });

  const [grade6, grade7, grade8] = await Promise.all([
    prisma.gradeLevel.create({
      data: { academicYearId: academicYear.id, name: "Grade 6", sequence: 6 },
    }),
    prisma.gradeLevel.create({
      data: { academicYearId: academicYear.id, name: "Grade 7", sequence: 7 },
    }),
    prisma.gradeLevel.create({
      data: { academicYearId: academicYear.id, name: "Grade 8", sequence: 8 },
    }),
  ]);

  // 5. 6 sections (2 per grade: A & B in Main Campus for grades 6–7, A & B in North for grade 8; or 2 per branch)
  const sections = await Promise.all([
    prisma.section.create({
      data: {
        gradeLevelId: grade6.id,
        branchId: branch1.id,
        name: "A",
        room: "101",
        maxCapacity: 30,
      },
    }),
    prisma.section.create({
      data: {
        gradeLevelId: grade6.id,
        branchId: branch1.id,
        name: "B",
        room: "102",
        maxCapacity: 30,
      },
    }),
    prisma.section.create({
      data: {
        gradeLevelId: grade7.id,
        branchId: branch1.id,
        name: "A",
        room: "201",
        maxCapacity: 30,
      },
    }),
    prisma.section.create({
      data: {
        gradeLevelId: grade7.id,
        branchId: branch1.id,
        name: "B",
        room: "202",
        maxCapacity: 30,
      },
    }),
    prisma.section.create({
      data: {
        gradeLevelId: grade8.id,
        branchId: branch2.id,
        name: "A",
        room: "N101",
        maxCapacity: 30,
      },
    }),
    prisma.section.create({
      data: {
        gradeLevelId: grade8.id,
        branchId: branch2.id,
        name: "B",
        room: "N102",
        maxCapacity: 30,
      },
    }),
  ]);

  // 6. 2 subjects: CS-101, CS-102 (requirements)
  const [subject101, subject102] = await Promise.all([
    prisma.subject.create({
      data: {
        institutionId: institution.id,
        code: "CS-101",
        name: "Introduction to Programming",
        description: "Block-based and introductory text programming",
        gradeRange: { min: 3, max: 8 },
        tools: ["scratch", "blockly"],
        standards: {},
      },
    }),
    prisma.subject.create({
      data: {
        institutionId: institution.id,
        code: "CS-102",
        name: "Web Development Basics",
        description: "HTML, CSS, and JavaScript fundamentals",
        gradeRange: { min: 6, max: 10 },
        tools: ["blockly", "javascript"],
        standards: {},
      },
    }),
  ]);

  // 7. 10 users: 1 admin, 3 teachers, 6 students (profile: firstName, lastName, etc.)
  const adminUser = await prisma.user.create({
    data: {
      institutionId: institution.id,
      email: "admin@demo-eduverse.local",
      password: hashedPassword,
      profile: {
        firstName: "Alex",
        lastName: "Admin",
        username: "admin",
        dateOfBirth: null,
      },
      status: "ACTIVE",
    },
  });

  const teachers = await Promise.all([
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "sarah.chen@demo-eduverse.local",
        password: hashedPassword,
        profile: {
          firstName: "Sarah",
          lastName: "Chen",
          username: "sarah.chen",
        },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "mike.ross@demo-eduverse.local",
        password: hashedPassword,
        profile: {
          firstName: "Mike",
          lastName: "Ross",
          username: "mike.ross",
        },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "jordan.lee@demo-eduverse.local",
        password: hashedPassword,
        profile: {
          firstName: "Jordan",
          lastName: "Lee",
          username: "jordan.lee",
        },
        status: "ACTIVE",
      },
    }),
  ]);

  const students = await Promise.all([
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student1@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Sam", lastName: "Student", username: "student1" },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student2@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Jamie", lastName: "Jones", username: "student2" },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student3@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Casey", lastName: "Brown", username: "student3" },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student4@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Riley", lastName: "Davis", username: "student4" },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student5@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Morgan", lastName: "Wilson", username: "student5" },
        status: "ACTIVE",
      },
    }),
    prisma.user.create({
      data: {
        institutionId: institution.id,
        email: "student6@demo-eduverse.local",
        password: hashedPassword,
        profile: { firstName: "Taylor", lastName: "Martinez", username: "student6" },
        status: "ACTIVE",
      },
    }),
  ]);

  // 8. Parent/guardian user (for Family portal; access is via GuardianStudent link, no role required)
  const parentUser = await prisma.user.create({
    data: {
      institutionId: institution.id,
      email: "parent1@demo-eduverse.local",
      password: hashedPassword,
      profile: { firstName: "Pat", lastName: "Parent", username: "parent1" },
      status: "ACTIVE",
    },
  });

  // 9. UserRole assignments
  await prisma.userRole.create({
    data: { userId: adminUser.id, roleId: roleAdmin.id },
  });
  await Promise.all(
    teachers.map((t) =>
      prisma.userRole.create({ data: { userId: t.id, roleId: roleTeacher.id } })
    )
  );
  await Promise.all(
    students.map((s) =>
      prisma.userRole.create({ data: { userId: s.id, roleId: roleStudent.id } })
    )
  );

  // 10. Guardian–student link (parent can view student in Family portal)
  await prisma.guardianStudent.create({
    data: {
      guardianId: parentUser.id,
      studentId: students[0].id,
      relationship: "Parent",
      isPrimary: true,
      canViewGrades: true,
      canViewPortfolio: true,
      canCommunicate: true,
    },
  });

  // 11. Enroll students in sections (e.g. 2 per section for 6 sections = 12 enrollments; 6 students → 1 each in first 6 sections or spread)
  await Promise.all([
    prisma.enrollment.create({
      data: { studentId: students[0].id, sectionId: sections[0].id, status: "ACTIVE" },
    }),
    prisma.enrollment.create({
      data: { studentId: students[1].id, sectionId: sections[0].id, status: "ACTIVE" },
    }),
    prisma.enrollment.create({
      data: { studentId: students[2].id, sectionId: sections[1].id, status: "ACTIVE" },
    }),
    prisma.enrollment.create({
      data: { studentId: students[3].id, sectionId: sections[2].id, status: "ACTIVE" },
    }),
    prisma.enrollment.create({
      data: { studentId: students[4].id, sectionId: sections[3].id, status: "ACTIVE" },
    }),
    prisma.enrollment.create({
      data: { studentId: students[5].id, sectionId: sections[4].id, status: "ACTIVE" },
    }),
  ]);

  // 12. Class schedules: assign teachers to section+subject (schedule JSON: days, startTime, endTime)
  const scheduleJson = { days: ["Mon", "Wed"], startTime: "10:00", endTime: "11:30" };
  await Promise.all([
    prisma.classSchedule.create({
      data: {
        sectionId: sections[0].id,
        subjectId: subject101.id,
        teacherId: teachers[0].id,
        schedule: scheduleJson,
        room: "101",
        status: "ACTIVE",
      },
    }),
    prisma.classSchedule.create({
      data: {
        sectionId: sections[2].id,
        subjectId: subject101.id,
        teacherId: teachers[0].id,
        schedule: scheduleJson,
        room: "201",
        status: "ACTIVE",
      },
    }),
    prisma.classSchedule.create({
      data: {
        sectionId: sections[1].id,
        subjectId: subject102.id,
        teacherId: teachers[1].id,
        schedule: { days: ["Tue", "Thu"], startTime: "09:00", endTime: "10:30" },
        room: "102",
        status: "ACTIVE",
      },
    }),
    prisma.classSchedule.create({
      data: {
        sectionId: sections[4].id,
        subjectId: subject102.id,
        teacherId: teachers[2].id,
        schedule: scheduleJson,
        room: "N101",
        status: "ACTIVE",
      },
    }),
  ]);

  console.log("Seed completed:");
  console.log("  - 1 institution:", institution.slug);
  console.log("  - 2 branches, 3 grade levels, 6 sections");
  console.log("  - 11 users (1 admin, 3 teachers, 6 students, 1 parent)");
  console.log("  - 2 subjects: CS-101, CS-102");
  console.log("  - 1 guardian–student link (parent1 ↔ student1)");
  console.log("  - Enrollments and class schedules created.");
  console.log("  Demo password for all users:", DEFAULT_PASSWORD);
  return null;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
