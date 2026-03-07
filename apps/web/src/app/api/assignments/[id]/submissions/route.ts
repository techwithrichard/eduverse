import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * GET /api/assignments/[id]/submissions — list submissions for assignment (teacher or admin)
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id: assignmentId } = await params;
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    select: { scheduleId: true, schedule: { select: { teacherId: true } } },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isTeacher = assignment.schedule.teacherId === session.user.id;
  if (!isAdmin && !isTeacher) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const submissions = await prisma.submission.findMany({
    where: { assignmentId },
    include: {
      student: {
        select: {
          id: true,
          email: true,
          profile: true,
        },
      },
      project: {
        select: { id: true, title: true, type: true },
      },
    },
    orderBy: [{ status: "asc" }, { submittedAt: "desc" }],
  });

  return NextResponse.json(
    submissions.map((s) => ({
      id: s.id,
      assignmentId: s.assignmentId,
      studentId: s.studentId,
      projectId: s.projectId,
      status: s.status,
      submittedAt: s.submittedAt?.toISOString() ?? null,
      content: s.content,
      autoScore: s.autoScore,
      teacherScore: s.teacherScore,
      feedback: s.feedback,
      gradedBy: s.gradedBy,
      gradedAt: s.gradedAt?.toISOString() ?? null,
      student: s.student,
      project: s.project,
    }))
  );
}
