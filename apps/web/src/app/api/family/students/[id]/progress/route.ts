/**
 * GET /api/family/students/[id]/progress — read-only grades & assignments for a linked student.
 * Requires canViewGrades on the GuardianStudent link.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: studentId } = await params;
  const link = await prisma.guardianStudent.findFirst({
    where: { guardianId: session.user.id, studentId },
  });
  if (!link || !link.canViewGrades) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId, status: "ACTIVE" },
    select: { sectionId: true },
  });
  const sectionIds = enrollments.map((e) => e.sectionId);
  const schedules = await prisma.classSchedule.findMany({
    where: { sectionId: { in: sectionIds } },
    select: { id: true },
  });
  const scheduleIds = schedules.map((s) => s.id);

  const assignments = await prisma.assignment.findMany({
    where: { scheduleId: { in: scheduleIds } },
    include: {
      schedule: {
        include: {
          subject: { select: { code: true, name: true } },
          section: { select: { name: true } },
        },
      },
    },
    orderBy: { dueDate: "asc" },
    take: 200,
  });

  const assignmentIds = assignments.map((a) => a.id);
  const submissions =
    assignmentIds.length > 0
      ? await prisma.submission.findMany({
          where: { assignmentId: { in: assignmentIds }, studentId },
          select: {
            assignmentId: true,
            status: true,
            submittedAt: true,
            autoScore: true,
            teacherScore: true,
            feedback: true,
            learnerSummary: true,
            attachmentUrl: true,
            attachmentName: true,
          },
        })
      : [];
  const submissionByAssignmentId = new Map(submissions.map((s) => [s.assignmentId, s]));

  const withSubmissions = assignments.map((a) => {
    const sub = submissionByAssignmentId.get(a.id);
    return {
      id: a.id,
      title: a.title,
      description: a.description ?? null,
      type: a.type,
      maxPoints: a.maxPoints,
      dueDate: a.dueDate?.toISOString() ?? null,
      subject: a.schedule?.subject?.code ?? "",
      section: a.schedule?.section?.name ?? "",
      submission: sub
        ? {
            status: sub.status,
            submittedAt: sub.submittedAt?.toISOString() ?? null,
            autoScore: sub.autoScore,
            teacherScore: sub.teacherScore,
            feedback: sub.feedback,
            learnerSummary: sub.learnerSummary,
            attachmentUrl: sub.attachmentUrl,
            attachmentName: sub.attachmentName,
          }
        : null,
    };
  });

  return NextResponse.json({ assignments: withSubmissions });
}
