/**
 * GET: Classes & Enrollment data for an academic year.
 * Query: academicYearId (optional; defaults to current year)
 * Returns: year, stats (totalStudents, classCount, sectionCount), gradeLevels with sections (enrolled, capacity, etc.)
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

function requireAdmin(session: unknown) {
  const s = session as { user?: { id?: string; roleNames?: string[]; institutionId?: string } } | null;
  if (!s?.user?.id || !s.user.roleNames?.includes("School Admin")) return null;
  return s.user.institutionId as string;
}

export async function GET(req: Request) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  let academicYearId = searchParams.get("academicYearId") ?? undefined;

  if (!academicYearId) {
    const current = await prisma.academicYear.findFirst({
      where: { institutionId, isCurrent: true },
      select: { id: true },
    });
    academicYearId = current?.id ?? undefined;
  }

  if (!academicYearId) {
    return NextResponse.json({
      year: null,
      stats: { totalStudents: 0, classCount: 0, sectionCount: 0 },
      gradeLevels: [],
    });
  }

  const year = await prisma.academicYear.findFirst({
    where: { id: academicYearId, institutionId },
  });
  if (!year) return NextResponse.json({ error: "Academic year not found" }, { status: 404 });

  const [gradeLevels, activeEnrollmentCount] = await Promise.all([
    prisma.gradeLevel.findMany({
      where: { academicYearId: year.id },
      orderBy: { sequence: "asc" },
      include: {
        sections: {
          orderBy: [{ sequence: "asc" }, { name: "asc" }],
          include: {
            branch: { select: { id: true, name: true } },
            _count: { select: { enrollments: true } },
            enrollments: { where: { status: "ACTIVE" }, select: { id: true } },
            schedules: {
              include: {
                teacher: { select: { id: true, profile: true } },
                subject: { select: { id: true, code: true, name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.enrollment.count({
      where: {
        status: "ACTIVE",
        section: { gradeLevel: { academicYearId: year.id } },
      },
    }),
  ]);

  const sectionIds = gradeLevels.flatMap((g) => g.sections.map((s) => s.id));
  const classCount = gradeLevels.length;
  const sectionCount = sectionIds.length;

  const tree = gradeLevels.map((gl) => ({
    id: gl.id,
    name: gl.name,
    sequence: gl.sequence,
    classType: gl.classType,
    description: gl.description,
    sections: gl.sections.map((s) => {
      const enrolled = s.enrollments?.length ?? s._count?.enrollments ?? 0;
      const teacher = s.schedules?.[0]?.teacher;
      const teacherName = teacher
        ? [(teacher.profile as { firstName?: string })?.firstName, (teacher.profile as { lastName?: string })?.lastName].filter(Boolean).join(" ") || null
        : null;
      return {
        id: s.id,
        name: s.name,
        room: s.room,
        maxCapacity: s.maxCapacity,
        enrolled,
        branchId: s.branchId,
        branchName: s.branch?.name ?? null,
        teacherName,
        schedules: (s.schedules ?? []).map((sch) => ({
          subject: sch.subject?.code ?? sch.subject?.name ?? "—",
          weeklyHours: sch.weeklyHours,
        })),
      };
    }),
  }));

  return NextResponse.json({
    year: {
      id: year.id,
      name: year.name,
      startDate: year.startDate.toISOString().slice(0, 10),
      endDate: year.endDate.toISOString().slice(0, 10),
      isCurrent: year.isCurrent,
      status: year.status,
    },
    stats: {
      totalStudents: activeEnrollmentCount,
      classCount,
      sectionCount,
    },
    gradeLevels: tree,
  });
}
