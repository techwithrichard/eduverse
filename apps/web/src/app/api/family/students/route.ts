/**
 * GET /api/family/students — list students linked to current user as guardian.
 * Returns each student with permission flags (canViewGrades, canViewPortfolio, canCommunicate).
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const links = await prisma.guardianStudent.findMany({
    where: { guardianId: session.user.id },
    include: {
      student: {
        select: {
          id: true,
          email: true,
          profile: true,
          status: true,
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

  const students = links.map((link) => {
    const profile = (link.student.profile as { firstName?: string; lastName?: string }) ?? {};
    const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || link.student.email;
    const sections = link.student.enrollments.map((e) => ({
      name: e.section.name,
      grade: e.section.gradeLevel?.name ?? "",
    }));
    return {
      id: link.student.id,
      name,
      email: link.student.email,
      sections,
      canViewGrades: link.canViewGrades,
      canViewPortfolio: link.canViewPortfolio,
      canCommunicate: link.canCommunicate,
      relationship: link.relationship,
      isPrimary: link.isPrimary,
    };
  });

  return NextResponse.json({ students });
}
