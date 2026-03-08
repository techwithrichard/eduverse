import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import {
  checkCanEnroll,
  logEnrollmentTransfer,
} from "@/lib/enrollment-rules";

/**
 * POST: move a student from one section to another (preserve enrollment history).
 * Body: { studentId, fromSectionId, toSectionId }
 * Enforces: same-grade rule, max capacity (ACTIVE only). Audit log records transfer.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;

  let body: { studentId: string; fromSectionId: string; toSectionId: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { studentId, fromSectionId, toSectionId } = body;
  if (!studentId || !fromSectionId || !toSectionId) {
    return NextResponse.json({ error: "studentId, fromSectionId, toSectionId required" }, { status: 400 });
  }
  if (fromSectionId === toSectionId) {
    return NextResponse.json({ error: "Source and target section must differ" }, { status: 400 });
  }

  const [fromSection, toSection, existing] = await Promise.all([
    prisma.section.findFirst({
      where: { id: fromSectionId, branch: { institutionId } },
    }),
    prisma.section.findFirst({
      where: { id: toSectionId, branch: { institutionId } },
    }),
    prisma.enrollment.findFirst({
      where: { studentId, sectionId: fromSectionId, status: "ACTIVE" },
    }),
  ]);

  if (!fromSection || !toSection) {
    return NextResponse.json({ error: "Section not found" }, { status: 404 });
  }
  if (!existing) {
    return NextResponse.json({ error: "Student not enrolled in source section" }, { status: 400 });
  }

  const [canEnroll, alreadyInTarget] = await Promise.all([
    checkCanEnroll(studentId, toSectionId, { excludeEnrollmentId: existing.id }),
    prisma.enrollment.findFirst({
      where: { studentId, sectionId: toSectionId, status: "ACTIVE" },
      select: { id: true },
    }),
  ]);
  if (!canEnroll.allowed) {
    return NextResponse.json(
      { error: canEnroll.error, code: canEnroll.code },
      { status: 400 }
    );
  }
  if (alreadyInTarget) {
    return NextResponse.json(
      { error: "Student already enrolled in target section", code: "ALREADY_ENROLLED" },
      { status: 400 }
    );
  }

  const newEnrollment = await prisma.enrollment.create({
    data: { studentId, sectionId: toSectionId, status: "ACTIVE" },
  });

  await Promise.all([
    prisma.enrollment.update({
      where: { id: existing.id },
      data: { status: "TRANSFERRED_WITHDRAWN", withdrawnAt: new Date() },
    }),
    logEnrollmentTransfer({
      userId: session.user.id,
      studentId,
      fromSectionId,
      toSectionId,
      previousEnrollmentId: existing.id,
      newEnrollmentId: newEnrollment.id,
    }),
  ]);

  return NextResponse.json({ ok: true });
}
