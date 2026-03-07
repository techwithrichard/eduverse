/**
 * GET /api/family/students/[id] — one linked student summary (for header/detail).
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
    include: {
      student: {
        select: {
          id: true,
          email: true,
          profile: true,
          enrollments: {
            where: { status: "ACTIVE" },
            select: {
              section: {
                select: {
                  name: true,
                  gradeLevel: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const profile = (link.student.profile as { firstName?: string; lastName?: string }) ?? {};
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || link.student.email;
  const sections = link.student.enrollments.map((e) => ({
    name: e.section.name,
    grade: e.section.gradeLevel?.name ?? "",
  }));

  return NextResponse.json({
    id: link.student.id,
    name,
    email: link.student.email,
    sections,
    canViewGrades: link.canViewGrades,
    canViewPortfolio: link.canViewPortfolio,
    canCommunicate: link.canCommunicate,
    relationship: link.relationship,
    isPrimary: link.isPrimary,
  });
}
