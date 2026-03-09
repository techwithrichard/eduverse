/**
 * PATCH /api/learn/projects/[id]/grade — set score and feedback (teacher or admin only).
 * Body: { submissionScore?: number, submissionFeedback?: string }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id: projectId } = await params;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, studentId: true },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const isAdmin = session.user.roleNames?.includes("School Admin");
  let isTeacherOfStudent = false;
  if (!isAdmin) {
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: project.studentId, status: "ACTIVE" },
      select: { sectionId: true },
    });
    const sectionIds = enrollments.map((e) => e.sectionId);
    const taught = await prisma.classSchedule.findFirst({
      where: {
        sectionId: { in: sectionIds },
        teacherId: session.user.id,
      },
    });
    isTeacherOfStudent = !!taught;
  }
  if (!isAdmin && !isTeacherOfStudent) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const submissionScore =
    typeof body.submissionScore === "number" && body.submissionScore >= 0
      ? Math.min(100, Math.round(body.submissionScore))
      : undefined;
  const submissionFeedback =
    typeof body.submissionFeedback === "string" ? body.submissionFeedback : undefined;

  const updates: { submissionScore?: number; submissionFeedback?: string } = {};
  if (submissionScore !== undefined) updates.submissionScore = submissionScore;
  if (submissionFeedback !== undefined) updates.submissionFeedback = submissionFeedback;
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Provide submissionScore and/or submissionFeedback" }, { status: 400 });
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: updates,
  });

  return NextResponse.json({
    id: updated.id,
    submissionScore: updated.submissionScore ?? null,
    submissionFeedback: (updated as { submissionFeedback?: string }).submissionFeedback ?? null,
  });
}
