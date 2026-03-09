/**
 * GET /api/family/students/[id]/portfolio — read-only projects for a linked student.
 * Requires canViewPortfolio on the GuardianStudent link.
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
  if (!link || !link.canViewPortfolio) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const projects = await prisma.project.findMany({
    where: { studentId },
    take: 200,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      visibility: true,
      thumbnail: true,
      status: true,
      dueDate: true,
      updatedAt: true,
      submittedAt: true,
      submissionAttachmentUrl: true,
      submissionAttachmentName: true,
      submissionScore: true,
      submissionFeedback: true,
      submissionSummary: true,
    },
  });

  return NextResponse.json({
    projects: projects.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      type: p.type,
      visibility: p.visibility,
      thumbnail: p.thumbnail,
      status: p.status,
      dueDate: p.dueDate?.toISOString() ?? null,
      updatedAt: p.updatedAt.toISOString(),
      submittedAt: p.submittedAt?.toISOString() ?? null,
      submissionAttachmentUrl: p.submissionAttachmentUrl ?? null,
      submissionAttachmentName: p.submissionAttachmentName ?? null,
      submissionScore: p.submissionScore ?? null,
      submissionFeedback: p.submissionFeedback ?? null,
      submissionSummary: p.submissionSummary ?? null,
    })),
  });
}
