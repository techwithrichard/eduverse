import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * GET: list enrollments (students) for a section. Query: sectionId
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  const sectionId = new URL(req.url).searchParams.get("sectionId");
  if (!sectionId) return NextResponse.json({ error: "sectionId required" }, { status: 400 });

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
  });

  const list = enrollments.map((e) => ({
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

  return NextResponse.json({ enrollments: list });
}
