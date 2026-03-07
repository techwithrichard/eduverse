import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * POST: Auto-unenroll from previous year (requirements 6.2 / todo 11.2).
 * Withdraws all ACTIVE enrollments in sections that belong to academic years
 * where isCurrent is false. Call when a new academic year has been set as current.
 */
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const nonCurrentYears = await prisma.academicYear.findMany({
    where: { institutionId, isCurrent: false },
    select: { id: true },
  });
  if (nonCurrentYears.length === 0) {
    return NextResponse.json({
      ok: true,
      message: "No previous academic years to close.",
      withdrawnCount: 0,
    });
  }

  const gradeLevels = await prisma.gradeLevel.findMany({
    where: { academicYearId: { in: nonCurrentYears.map((y) => y.id) } },
    select: { id: true },
  });
  const gradeLevelIds = gradeLevels.map((g) => g.id);
  if (gradeLevelIds.length === 0) {
    return NextResponse.json({
      ok: true,
      message: "No grade levels in previous years.",
      withdrawnCount: 0,
    });
  }

  const sections = await prisma.section.findMany({
    where: { gradeLevelId: { in: gradeLevelIds } },
    select: { id: true },
  });
  const sectionIds = sections.map((s) => s.id);
  if (sectionIds.length === 0) {
    return NextResponse.json({
      ok: true,
      message: "No sections in previous years.",
      withdrawnCount: 0,
    });
  }

  const result = await prisma.enrollment.updateMany({
    where: {
      sectionId: { in: sectionIds },
      status: "ACTIVE",
    },
    data: {
      status: "TRANSFERRED_WITHDRAWN",
      withdrawnAt: new Date(),
    },
  });

  return NextResponse.json({
    ok: true,
    message: "Previous year enrollments closed.",
    withdrawnCount: result.count,
  });
}
