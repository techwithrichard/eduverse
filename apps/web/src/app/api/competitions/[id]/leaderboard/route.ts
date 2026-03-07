import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * GET /api/competitions/[id]/leaderboard
 * Returns entries with rank by score (desc), with student display name (privacy-aware: username or "Coder #xxxx")
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id: competitionId } = await params;

  const competition = await prisma.competition.findUnique({
    where: { id: competitionId },
  });
  if (!competition) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const entries = await prisma.competitionEntry.findMany({
    where: { competitionId },
    include: {
      student: {
        select: {
          id: true,
          profile: true,
          email: true,
        },
      },
    },
    orderBy: [{ score: "desc" }, { submittedAt: "asc" }],
  });

  const projectIds = entries.map((e) => e.projectId).filter((id): id is string => id != null);
  const projects =
    projectIds.length > 0
      ? await prisma.project.findMany({
          where: { id: { in: projectIds } },
          select: { id: true, title: true },
        })
      : [];
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const viewerId = session.user.id;
  const list = entries.map((e, index) => {
    const profile = e.student.profile as { firstName?: string; lastName?: string; username?: string } | null;
    const rank = e.rank ?? index + 1;
    let displayName = "Coder #" + e.studentId.slice(-4);
    if (e.studentId === viewerId) {
      displayName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || e.student.email || "You";
    } else if (profile?.username) {
      displayName = profile.username;
    } else if (profile?.firstName || profile?.lastName) {
      displayName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || displayName;
    }
    return {
      id: e.id,
      studentId: e.studentId,
      displayName,
      rank,
      score: e.score,
      submittedAt: e.submittedAt?.toISOString() ?? null,
      feedback: e.feedback,
      project: e.projectId != null ? projectById.get(e.projectId) ?? null : null,
    };
  });

  return NextResponse.json({
    competitionId,
    competitionTitle: competition.title,
    status: competition.status,
    entries: list,
  });
}
