/**
 * Enrollment rules (requirements 6.2 / todo 11.2):
 * - Block enrollment in two sections of same grade at once
 * - Enforce section max capacity
 * - Transfer history preserved via AuditLog
 */
import { prisma } from "@eduverse/database";

/**
 * Returns true if student already has an ACTIVE enrollment in a section
 * with the same grade level as the given section (optionally excluding one enrollment).
 */
export async function hasActiveEnrollmentInSameGrade(
  studentId: string,
  sectionId: string,
  excludeEnrollmentId?: string
): Promise<boolean> {
  const section = await prisma.section.findUnique({
    where: { id: sectionId },
    select: { gradeLevelId: true },
  });
  if (!section) return false;

  const existing = await prisma.enrollment.findFirst({
    where: {
      studentId,
      status: "ACTIVE",
      section: { gradeLevelId: section.gradeLevelId },
      ...(excludeEnrollmentId ? { id: { not: excludeEnrollmentId } } : {}),
    },
  });
  return !!existing;
}

/**
 * Count of ACTIVE enrollments in the section (for capacity check).
 */
export async function getActiveEnrollmentCount(sectionId: string): Promise<number> {
  return prisma.enrollment.count({
    where: { sectionId, status: "ACTIVE" },
  });
}

export type EnrollCheckResult =
  | { allowed: true }
  | { allowed: false; error: string; code: string };

/**
 * Check if enrolling a student into a section is allowed by enrollment rules.
 * - Same grade: not allowed if student already has ACTIVE enrollment in same grade (unless excluding that enrollment).
 * - Capacity: not allowed if section is at or over maxCapacity.
 */
export async function checkCanEnroll(
  studentId: string,
  sectionId: string,
  options?: { excludeEnrollmentId?: string }
): Promise<EnrollCheckResult> {
  const [section, sameGrade, activeCount] = await Promise.all([
    prisma.section.findUnique({
      where: { id: sectionId },
      select: { gradeLevelId: true, maxCapacity: true },
    }),
    hasActiveEnrollmentInSameGrade(
      studentId,
      sectionId,
      options?.excludeEnrollmentId
    ),
    getActiveEnrollmentCount(sectionId),
  ]);

  if (!section) {
    return { allowed: false, error: "Section not found", code: "SECTION_NOT_FOUND" };
  }
  if (sameGrade) {
    return {
      allowed: false,
      error: "Student cannot be enrolled in two sections of the same grade at once.",
      code: "SAME_GRADE",
    };
  }
  if (activeCount >= section.maxCapacity) {
    return {
      allowed: false,
      error: "Section is at maximum capacity.",
      code: "OVER_CAPACITY",
    };
  }
  return { allowed: true };
}

/**
 * Batch check enrollment rules for one student and multiple sections.
 * Reduces DB round-trips from O(3*N) to O(4) (sections, counts, student enrollments by grade).
 */
export async function batchCheckCanEnroll(
  studentId: string,
  sectionIds: string[]
): Promise<Map<string, EnrollCheckResult>> {
  const results = new Map<string, EnrollCheckResult>();
  if (sectionIds.length === 0) return results;

  const [sections, enrollmentCounts, studentEnrollmentsInGrades] = await Promise.all([
    prisma.section.findMany({
      where: { id: { in: sectionIds } },
      select: { id: true, gradeLevelId: true, maxCapacity: true },
    }),
    prisma.enrollment.groupBy({
      by: ["sectionId"],
      _count: true,
      where: { sectionId: { in: sectionIds }, status: "ACTIVE" },
    }),
    (async () => {
      const sectionsForGrades = await prisma.section.findMany({
        where: { id: { in: sectionIds } },
        select: { gradeLevelId: true },
      });
      const gradeLevelIds = [...new Set(sectionsForGrades.map((s) => s.gradeLevelId))];
      return prisma.enrollment.findMany({
        where: {
          studentId,
          status: "ACTIVE",
          section: { gradeLevelId: { in: gradeLevelIds } },
        },
        select: { section: { select: { gradeLevelId: true } } },
      });
    })(),
  ]);

  const sectionMap = new Map(sections.map((s) => [s.id, s]));
  const countBySection = new Map(enrollmentCounts.map((c) => [c.sectionId, c._count]));
  const studentGradeIds = new Set(
    studentEnrollmentsInGrades.map((e) => e.section?.gradeLevelId).filter(Boolean) as string[]
  );

  for (const sectionId of sectionIds) {
    const section = sectionMap.get(sectionId);
    if (!section) {
      results.set(sectionId, { allowed: false, error: "Section not found", code: "SECTION_NOT_FOUND" });
      continue;
    }
    if (studentGradeIds.has(section.gradeLevelId)) {
      results.set(sectionId, {
        allowed: false,
        error: "Student cannot be enrolled in two sections of the same grade at once.",
        code: "SAME_GRADE",
      });
      continue;
    }
    const count = countBySection.get(sectionId) ?? 0;
    if (count >= section.maxCapacity) {
      results.set(sectionId, {
        allowed: false,
        error: "Section is at maximum capacity.",
        code: "OVER_CAPACITY",
      });
      continue;
    }
    results.set(sectionId, { allowed: true });
  }
  return results;
}

/**
 * Log enrollment transfer to audit log (transfer history preservation).
 */
export async function logEnrollmentTransfer(params: {
  userId: string;
  studentId: string;
  fromSectionId: string;
  toSectionId: string;
  previousEnrollmentId: string;
  newEnrollmentId: string;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: "ENROLLMENT_TRANSFER",
      resource: "Enrollment",
      resourceId: params.previousEnrollmentId,
      details: {
        studentId: params.studentId,
        fromSectionId: params.fromSectionId,
        toSectionId: params.toSectionId,
        newEnrollmentId: params.newEnrollmentId,
        at: new Date().toISOString(),
      },
    },
  });
}
