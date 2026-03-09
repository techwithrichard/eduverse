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
    },
    orderBy: { submittedAt: "desc" },
  });

  const needsGradingFirst = (a: { status: string }, b: { status: string }) => {
    const needs = (s: string) => s === "SUBMITTED" || s === "LATE" ? 0 : 1;
    return needs(a.status) - needs(b.status);
  };
  submissions.sort(needsGradingFirst);

  const projectIds = submissions.map((s) => s.projectId).filter((id): id is string => id != null);
  const projects = projectIds.length > 0
    ? await prisma.project.findMany({
        where: { id: { in: projectIds } },
        select: { id: true, title: true, type: true },
      })
    : [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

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
      learnerSummary: s.learnerSummary,
      attachmentUrl: s.attachmentUrl,
      attachmentName: s.attachmentName,
      attachmentMime: s.attachmentMime,
      gradedBy: s.gradedBy,
      gradedAt: s.gradedAt?.toISOString() ?? null,
      student: s.student,
      project: s.projectId != null ? projectById.get(s.projectId) ?? null : null,
      regradeRequestedAt: (s.content as { regradeRequestedAt?: string } | null)?.regradeRequestedAt ?? null,
    }))
  );
}
