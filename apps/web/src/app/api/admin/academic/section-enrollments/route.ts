import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const DEFAULT_ENROLLMENTS_LIMIT = 200;
const MAX_ENROLLMENTS_LIMIT = 500;

/**
 * GET: list enrollments (students) for a section. Query: sectionId, limit?, cursor?
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  const { searchParams } = new URL(req.url);
  const sectionId = searchParams.get("sectionId");
  if (!sectionId) return NextResponse.json({ error: "sectionId required" }, { status: 400 });
  const limit = Math.min(
    Number(searchParams.get("limit")) || DEFAULT_ENROLLMENTS_LIMIT,
    MAX_ENROLLMENTS_LIMIT
  );
  const cursor = searchParams.get("cursor") ?? undefined;

  const section = await prisma.section.findFirst({
    where: { id: sectionId, branch: { institutionId } },
  });
  if (!section) return NextResponse.json({ error: "Section not found" }, { status: 404 });

  const enrollments = await prisma.enrollment.findMany({
    where: { sectionId, status: "ACTIVE" },
    include: {
      student: {
        select: {
          id: true,
          email: true,
          profile: true,
          status: true,
        },
      },
    },
    orderBy: { enrolledAt: "asc" },
    take: limit + 1,
    skip: cursor ? 1 : 0,
    cursor: cursor ? { id: cursor } : undefined,
  });

  const hasMore = enrollments.length > limit;
  const slice = hasMore ? enrollments.slice(0, limit) : enrollments;
  const nextCursor = hasMore ? slice[slice.length - 1]?.id : null;
  const result = slice.map((e) => ({
    id: e.id,
    studentId: e.studentId,
    enrolledAt: e.enrolledAt.toISOString(),
    student: {
      id: e.student.id,
      email: e.student.email,
      profile: e.student.profile,
      status: e.student.status,
    },
  }));

  if (cursor !== undefined) return NextResponse.json({ enrollments: result, nextCursor });
  return NextResponse.json({ enrollments: result });
}
