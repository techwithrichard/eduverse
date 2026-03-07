import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * PATCH /api/competition-entries/[id] — judge entry (score, feedback, rank)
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

  const entry = await prisma.competitionEntry.findUnique({
    where: { id },
    include: {
      competition: {
        select: { creatorId: true, institutionId: true },
      },
    },
  });
  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isCreator = entry.competition.creatorId === session.user.id;
  if (!isAdmin && !isCreator) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const score = typeof body.score === "number" ? body.score : undefined;
  const feedback = typeof body.feedback === "string" ? body.feedback : undefined;
  const rank = typeof body.rank === "number" ? body.rank : undefined;

  const updated = await prisma.competitionEntry.update({
    where: { id },
    data: {
      ...(score !== undefined && { score }),
      ...(feedback !== undefined && { feedback }),
      ...(rank !== undefined && { rank }),
    },
  });

  return NextResponse.json({
    id: updated.id,
    score: updated.score,
    rank: updated.rank,
    feedback: updated.feedback,
  });
}
