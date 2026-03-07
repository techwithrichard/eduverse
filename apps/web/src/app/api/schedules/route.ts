import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * GET /api/schedules
 * - No params: list class schedules for current user (teacher: schedules I teach; admin: all in institution)
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");

  const institutionId = session.user.institutionId as string | undefined;
  const schedules = await prisma.classSchedule.findMany({
    where: isAdmin && institutionId
      ? { section: { gradeLevel: { academicYear: { institutionId } } } }
      : { teacherId: session.user.id },
    include: {
      section: {
        select: { id: true, name: true, gradeLevel: { select: { name: true } } },
      },
      subject: { select: { id: true, code: true, name: true } },
      _count: { select: { assignments: true } },
    },
    orderBy: [{ section: { name: "asc" } }, { subject: { code: "asc" } }],
  });

  return NextResponse.json(
    schedules.map((s) => ({
      id: s.id,
      sectionId: s.sectionId,
      subjectId: s.subjectId,
      section: s.section,
      subject: s.subject,
      assignmentCount: s._count.assignments,
    }))
  );
}
