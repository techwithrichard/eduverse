import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * POST /api/competitions/[id]/entries — register & submit entry (student)
 * Body: { projectId?: string } — link project as submission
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
  const { id: competitionId } = await params;

  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (competition.status !== "OPEN" && competition.status !== "IN_PROGRESS") {
    return NextResponse.json({ error: "Competition not open for registration" }, { status: 400 });
  }
  if (competition.maxParticipants != null) {
    const count = await prisma.competitionEntry.count({ where: { competitionId } });
    if (count >= competition.maxParticipants) {
      return NextResponse.json({ error: "Competition is full" }, { status: 400 });
    }
  }

  const body = await req.json().catch(() => ({}));
  const projectId = typeof body.projectId === "string" ? body.projectId.trim() || null : null;

  if (projectId) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, studentId },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found or not yours" }, { status: 400 });
    }
  }

  const entry = await prisma.competitionEntry.upsert({
    where: {
      competitionId_studentId: { competitionId, studentId },
    },
    create: {
      competitionId,
      studentId,
      projectId: projectId ?? undefined,
      submittedAt: projectId ? new Date() : undefined,
    },
    update: {
      projectId: projectId ?? undefined,
      submittedAt: projectId ? new Date() : undefined,
    },
  });

  return NextResponse.json({
    id: entry.id,
    projectId: entry.projectId,
    submittedAt: entry.submittedAt?.toISOString() ?? null,
  });
}
