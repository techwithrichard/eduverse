import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { AssignmentType } from "@prisma/client";

async function canManageAssignment(assignmentId: string, userId: string, roleNames: string[] = []) {
  const a = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { schedule: { select: { teacherId: true } } },
  });
  if (!a) return { allowed: false, assignment: null as typeof a };
  const isAdmin = roleNames.includes("School Admin");
  const isTeacher = a.schedule.teacherId === userId;
  return { allowed: isAdmin || isTeacher, assignment: a };
}

/**
 * GET /api/assignments/[id] — get one assignment (teacher/admin or student in that class)
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const assignment = await prisma.assignment.findUnique({
    where: { id },
    include: {
      schedule: {
        include: {
          subject: { select: { code: true, name: true } },
          section: { select: { name: true } },
        },
      },
    },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isTeacher = assignment.schedule.teacherId === session.user.id;
  if (isAdmin || isTeacher) {
    return NextResponse.json({
      ...assignment,
      dueDate: assignment.dueDate?.toISOString() ?? null,
    });
  }
  // Student: must be enrolled in this schedule's section
  const enrolled = await prisma.enrollment.findFirst({
    where: {
      studentId: session.user.id,
      sectionId: assignment.schedule.sectionId,
      status: "ACTIVE",
    },
  });
  if (!enrolled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const submission = await prisma.submission.findUnique({
    where: {
      assignmentId_studentId: { assignmentId: id, studentId: session.user.id },
    },
  });
  return NextResponse.json({
    ...assignment,
    dueDate: assignment.dueDate?.toISOString() ?? null,
    submission: submission
      ? {
          id: submission.id,
          status: submission.status,
          submittedAt: submission.submittedAt?.toISOString() ?? null,
          autoScore: submission.autoScore,
          teacherScore: submission.teacherScore,
          feedback: submission.feedback,
          learnerSummary: submission.learnerSummary,
          attachmentUrl: submission.attachmentUrl,
          attachmentName: submission.attachmentName,
          regradeRequestedAt: (submission.content as { regradeRequestedAt?: string } | null)?.regradeRequestedAt ?? null,
        }
      : null,
  });
}

/**
 * PATCH /api/assignments/[id] — update (teacher or admin)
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
  const { allowed, assignment } = await canManageAssignment(id, session.user.id, session.user.roleNames ?? []);
  if (!allowed || !assignment) {
    return NextResponse.json({ error: assignment ? "Forbidden" : "Not found" }, { status: assignment ? 403 : 404 });
  }
  const body = await req.json().catch(() => ({}));
  const data: {
    title?: string;
    description?: string | null;
    type?: AssignmentType;
    dueDate?: Date | null;
    rubric?: unknown;
    starterCode?: unknown;
    autoTestCases?: unknown;
    maxPoints?: number;
    allowLateSubmit?: boolean;
  } = {};
  if (typeof body.title === "string") data.title = body.title.trim() || assignment.title;
  if (body.description !== undefined) data.description = typeof body.description === "string" ? body.description : null;
  if (typeof body.type === "string" && ["PROJECT", "CODING_CHALLENGE", "QUIZ", "PEER_REVIEW"].includes(body.type)) {
    data.type = body.type as AssignmentType;
  }
  if (body.dueDate !== undefined) data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  if (body.rubric !== undefined) data.rubric = body.rubric;
  if (body.starterCode !== undefined) data.starterCode = body.starterCode;
  if (body.autoTestCases !== undefined) data.autoTestCases = body.autoTestCases;
  if (typeof body.maxPoints === "number" && body.maxPoints >= 0) data.maxPoints = body.maxPoints;
  if (typeof body.allowLateSubmit === "boolean") data.allowLateSubmit = body.allowLateSubmit;

  const updated = await prisma.assignment.update({
    where: { id },
    data,
  });
  return NextResponse.json({
    ...updated,
    dueDate: updated.dueDate?.toISOString() ?? null,
  });
}

/**
 * DELETE /api/assignments/[id] — delete (teacher or admin)
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const { allowed, assignment } = await canManageAssignment(id, session.user.id, session.user.roleNames ?? []);
  if (!allowed || !assignment) {
    return NextResponse.json({ error: assignment ? "Forbidden" : "Not found" }, { status: assignment ? 403 : 404 });
  }
  await prisma.assignment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
