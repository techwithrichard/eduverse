import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import { runAutoGrade } from "@/lib/auto-grade";

/**
 * POST /api/assignments/[id]/submit — submit assignment (student)
 * Body: { projectId?: string, content?: object, learnerSummary?: string, attachmentUrl?: string, attachmentName?: string, attachmentMime?: string }
 * Submit a project, and/or a file (via attachmentUrl) and/or a brief overview (learnerSummary).
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const studentId = session.user.id;
  const { id: assignmentId } = await params;

  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    select: {
      schedule: { select: { sectionId: true } },
      autoTestCases: true,
      maxPoints: true,
      dueDate: true,
      allowLateSubmit: true,
    },
  });
  if (!assignment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const enrolled = await prisma.enrollment.findFirst({
    where: {
      studentId,
      sectionId: assignment.schedule.sectionId,
      status: "ACTIVE",
    },
  });
  if (!enrolled) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const projectId = typeof body.projectId === "string" ? body.projectId.trim() || null : null;
  const content = body.content && typeof body.content === "object" ? body.content : null;
  const learnerSummary = typeof body.learnerSummary === "string" ? body.learnerSummary.trim() || null : null;
  const attachmentUrl = typeof body.attachmentUrl === "string" ? body.attachmentUrl.trim() || null : null;
  const attachmentName = typeof body.attachmentName === "string" ? body.attachmentName.trim() || null : null;
  const attachmentMime = typeof body.attachmentMime === "string" ? body.attachmentMime.trim() || null : null;

  if (projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, studentId },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found or not yours" }, { status: 400 });
    }
  }

  if (!projectId && !content && !attachmentUrl) {
    return NextResponse.json(
      { error: "Provide a project, content, or file attachment" },
      { status: 400 }
    );
  }

  const now = new Date();
  const isLate = assignment.dueDate && now > assignment.dueDate;
  if (isLate && !assignment.allowLateSubmit) {
    return NextResponse.json({ error: "Late submissions not allowed" }, { status: 400 });
  }

  const status = isLate ? "LATE" : "SUBMITTED";

  const autoScore = runAutoGrade({
    autoTestCases: assignment.autoTestCases,
    maxPoints: assignment.maxPoints,
    content: content ?? undefined,
  });

  const submission = await prisma.submission.upsert({
    where: {
      assignmentId_studentId: { assignmentId, studentId },
    },
    create: {
      assignmentId,
      studentId,
      projectId: projectId ?? undefined,
      content: content ?? undefined,
      learnerSummary: learnerSummary ?? undefined,
      attachmentUrl: attachmentUrl ?? undefined,
      attachmentName: attachmentName ?? undefined,
      attachmentMime: attachmentMime ?? undefined,
      status,
      submittedAt: now,
      autoScore: autoScore ?? undefined,
    },
    update: {
      projectId: projectId ?? undefined,
      content: content ?? undefined,
      learnerSummary: learnerSummary ?? undefined,
      attachmentUrl: attachmentUrl ?? undefined,
      attachmentName: attachmentName ?? undefined,
      attachmentMime: attachmentMime ?? undefined,
      status,
      submittedAt: now,
      teacherScore: null,
      feedback: null,
      gradedBy: null,
      gradedAt: null,
      autoScore: autoScore ?? undefined,
    },
  });

  return NextResponse.json({
    id: submission.id,
    status: submission.status,
    submittedAt: submission.submittedAt?.toISOString() ?? null,
    autoScore: submission.autoScore ?? null,
  });
}
