import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { AssignmentType } from "@prisma/client";
import { notifyUsers } from "@/lib/notifications";

/**
 * GET /api/assignments
 * - ?scheduleId=... → list assignments for that schedule (teacher of schedule or School Admin)
 * - ?my=true → list assignments for current student (from enrollments)
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const scheduleId = searchParams.get("scheduleId");
  const my = searchParams.get("my") === "true";

  if (my) {
    // Student: assignments from sections I'm enrolled in
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId: session.user.id, status: "ACTIVE" },
      select: { sectionId: true },
    });
    const sectionIds = enrollments.map((e) => e.sectionId);
    const schedules = await prisma.classSchedule.findMany({
      where: { sectionId: { in: sectionIds } },
      select: { id: true },
    });
    const scheduleIds = schedules.map((s) => s.id);
    const assignmentIds: string[] = [];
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
    assignmentIds.push(...assignments.map((a) => a.id));

    const submissions =
      assignmentIds.length > 0
        ? await prisma.submission.findMany({
            where: {
              assignmentId: { in: assignmentIds },
              studentId: session.user.id!,
            },
            select: {
              id: true,
              assignmentId: true,
              status: true,
              submittedAt: true,
              autoScore: true,
              teacherScore: true,
              feedback: true,
            },
          })
        : [];
    const submissionByAssignmentId = new Map(submissions.map((s) => [s.assignmentId, s]));

    const withSubmission = assignments.map((a) => {
      const sub = submissionByAssignmentId.get(a.id);
      return {
        id: a.id,
        scheduleId: a.scheduleId,
        title: a.title,
        description: a.description,
        type: a.type,
        dueDate: a.dueDate?.toISOString() ?? null,
        maxPoints: a.maxPoints,
        allowLateSubmit: a.allowLateSubmit,
        schedule: a.schedule,
        submission: sub
          ? {
              id: sub.id,
              status: sub.status,
              submittedAt: sub.submittedAt?.toISOString() ?? null,
              autoScore: sub.autoScore,
              teacherScore: sub.teacherScore,
              feedback: sub.feedback,
            }
          : null,
      };
    });
    return NextResponse.json(withSubmission);
  }

  if (scheduleId) {
    // Teacher/Admin: list assignments for a schedule (verify access)
    const schedule = await prisma.classSchedule.findUnique({
      where: { id: scheduleId },
      select: { teacherId: true },
    });
    if (!schedule) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
    }
    const isAdmin = session.user.roleNames?.includes("School Admin");
    const isTeacher = schedule.teacherId === session.user.id;
    if (!isAdmin && !isTeacher) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const assignments = await prisma.assignment.findMany({
      where: { scheduleId },
      include: {
        _count: { select: { submissions: true } },
      },
      orderBy: { dueDate: "asc" },
    });
    return NextResponse.json(
      assignments.map((a) => ({
        ...a,
        dueDate: a.dueDate?.toISOString() ?? null,
        _count: a._count,
      }))
    );
  }

  return NextResponse.json({ error: "Missing scheduleId or my=true" }, { status: 400 });
}

/**
 * POST /api/assignments — create assignment (teacher of schedule or School Admin)
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const scheduleId = typeof body.scheduleId === "string" ? body.scheduleId.trim() : null;
  if (!scheduleId) {
    return NextResponse.json({ error: "scheduleId required" }, { status: 400 });
  }
  const schedule = await prisma.classSchedule.findUnique({
    where: { id: scheduleId },
    select: { teacherId: true, sectionId: true },
  });
  if (!schedule) {
    return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isTeacher = schedule.teacherId === session.user.id;
  if (!isAdmin && !isTeacher) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const title = typeof body.title === "string" ? body.title.trim() || "Untitled" : "Untitled";
  const description = typeof body.description === "string" ? body.description : null;
  const type = typeof body.type === "string" && ["PROJECT", "CODING_CHALLENGE", "QUIZ", "PEER_REVIEW"].includes(body.type)
    ? (body.type as AssignmentType)
    : "PROJECT";
  const dueDate = body.dueDate ? new Date(body.dueDate) : null;
  const rubric = body.rubric && typeof body.rubric === "object" ? body.rubric : null;
  const starterCode = body.starterCode && typeof body.starterCode === "object" ? body.starterCode : null;
  const autoTestCases = body.autoTestCases && typeof body.autoTestCases === "object" ? body.autoTestCases : null;
  const maxPoints = typeof body.maxPoints === "number" && body.maxPoints >= 0 ? body.maxPoints : 100;
  const allowLateSubmit = Boolean(body.allowLateSubmit);

  const assignment = await prisma.assignment.create({
    data: {
      scheduleId,
      title,
      description,
      type,
      dueDate,
      rubric,
      starterCode,
      autoTestCases,
      maxPoints,
      allowLateSubmit,
    },
  });

  // Notify students in class (requirements 7.2: Assignment posted → In-app, Email)
  const enrollments = await prisma.enrollment.findMany({
    where: { sectionId: schedule.sectionId, status: "ACTIVE" },
    select: { studentId: true },
  });
  const studentIds = enrollments.map((e) => e.studentId);
  if (studentIds.length > 0) {
    await notifyUsers(studentIds, "ASSIGNMENT_POSTED", `New assignment: ${title}`, {
      body: description ?? undefined,
      linkUrl: `/learn/assignments/${assignment.id}`,
    }).catch(() => {});
  }

  return NextResponse.json({
    ...assignment,
    dueDate: assignment.dueDate?.toISOString() ?? null,
  });
}
