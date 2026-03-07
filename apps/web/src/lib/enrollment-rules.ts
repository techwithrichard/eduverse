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
