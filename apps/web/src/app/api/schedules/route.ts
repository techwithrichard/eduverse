import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const DEFAULT_SCHEDULES_LIMIT = 200;
const MAX_SCHEDULES_LIMIT = 500;

/**
 * GET /api/schedules
 * - No params: list class schedules for current user (teacher: schedules I teach; admin: all in institution)
 * - Query: limit?, cursor?
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const { searchParams } = new URL(req.url);
  const limit = Math.min(
    Number(searchParams.get("limit")) || DEFAULT_SCHEDULES_LIMIT,
    MAX_SCHEDULES_LIMIT
  );
  const cursor = searchParams.get("cursor") ?? undefined;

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
    take: limit + 1,
    skip: cursor ? 1 : 0,
    cursor: cursor ? { id: cursor } : undefined,
  });

  const hasMore = schedules.length > limit;
  const list = hasMore ? schedules.slice(0, limit) : schedules;
  const nextCursor = hasMore ? list[list.length - 1]?.id : null;
  const mapped = list.map((s) => ({
    id: s.id,
    sectionId: s.sectionId,
    subjectId: s.subjectId,
    section: s.section,
    subject: s.subject,
    assignmentCount: s._count.assignments,
  }));

  if (cursor !== undefined) return NextResponse.json({ schedules: mapped, nextCursor });
  return NextResponse.json(mapped);
}
