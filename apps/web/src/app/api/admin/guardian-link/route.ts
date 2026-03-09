/**
 * POST /api/admin/guardian-link — link a guardian to a student (School Admin).
 * Body: { guardianId, studentId, relationship?, canViewGrades?, canViewPortfolio?, canCommunicate? }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const guardianId = typeof body.guardianId === "string" ? body.guardianId.trim() : null;
  const studentId = typeof body.studentId === "string" ? body.studentId.trim() : null;
  if (!guardianId || !studentId) {
    return NextResponse.json(
      { error: "guardianId and studentId required" },
      { status: 400 }
    );
  }

  const institutionId = session.user.institutionId as string;
  const [guardian, student] = await Promise.all([
    prisma.user.findFirst({
      where: { id: guardianId, institutionId },
      select: { id: true },
    }),
    prisma.user.findFirst({
      where: { id: studentId, institutionId },
      select: { id: true },
    }),
  ]);
  if (!guardian || !student) {
    return NextResponse.json({ error: "Guardian or student not found in this institution" }, { status: 404 });
  }

  const relationship = typeof body.relationship === "string" ? body.relationship.trim() || "GUARDIAN" : "GUARDIAN";
  const canViewGrades = body.canViewGrades !== false;
  const canViewPortfolio = body.canViewPortfolio !== false;
  const canCommunicate = body.canCommunicate !== false;
  const isPrimary = body.isPrimary === true;
  const receivesNotifications = body.receivesNotifications !== false;

  const link = await prisma.guardianStudent.upsert({
    where: {
      guardianId_studentId: { guardianId, studentId },
    },
    create: {
      guardianId,
      studentId,
      relationship,
      isPrimary,
      canViewGrades,
      canViewPortfolio,
      canCommunicate,
      receivesNotifications,
    },
    update: {
      relationship,
      isPrimary,
      canViewGrades,
      canViewPortfolio,
      canCommunicate,
      receivesNotifications,
    },
  });

  return NextResponse.json({
    id: link.id,
    guardianId: link.guardianId,
    studentId: link.studentId,
    relationship: link.relationship,
    canViewGrades: link.canViewGrades,
    canViewPortfolio: link.canViewPortfolio,
    canCommunicate: link.canCommunicate,
  });
}
