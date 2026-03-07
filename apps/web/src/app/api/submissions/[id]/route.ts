import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import { notifyUser } from "@/lib/notifications";

/**
 * PATCH /api/submissions/[id] — grade submission (teacher or admin)
 * Body: { teacherScore?: number, feedback?: string }
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      assignment: {
        include: { schedule: { select: { teacherId: true } } },
      },
    },
  });
  if (!submission) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isTeacher = submission.assignment.schedule.teacherId === session.user.id;
  if (!isAdmin && !isTeacher) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const teacherScore =
    typeof body.teacherScore === "number" && body.teacherScore >= 0
      ? Math.min(body.teacherScore, submission.assignment.maxPoints)
      : undefined;
  const feedback = typeof body.feedback === "string" ? body.feedback : undefined;

  const content = (submission.content as Record<string, unknown>) ?? {};
  const { regradeRequestedAt: _r, ...restContent } = content;

  const updated = await prisma.submission.update({
    where: { id },
    data: {
      ...(teacherScore !== undefined && { teacherScore }),
      ...(feedback !== undefined && { feedback }),
      gradedBy: session.user.id,
      gradedAt: new Date(),
      status: "GRADED",
      content: restContent,
    },
  });

  // Notify student (requirements 7.2: Grade published → In-app, Email, SMS)
  await notifyUser(
    submission.studentId,
    "GRADE_PUBLISHED",
    `Grade published: ${submission.assignment.title}`,
    {
      body: feedback ?? (teacherScore !== undefined ? `Score: ${teacherScore}/${submission.assignment.maxPoints}` : undefined),
      linkUrl: `/learn/assignments/${submission.assignmentId}`,
    }
  ).catch(() => {});

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    teacherScore: updated.teacherScore,
    feedback: updated.feedback,
    gradedAt: updated.gradedAt?.toISOString() ?? null,
  });
}
