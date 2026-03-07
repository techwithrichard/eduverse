import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { CompetitionArenaClient } from "./competition-arena-client";

type Props = { params: Promise<{ id: string }> };

export default async function CompetitionPage({ params }: Props) {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;

  const competition = await prisma.competition.findUnique({
    where: { id },
    include: { _count: { select: { entries: true } } },
  });
  if (!competition) redirect("/learn");

  const myEntry = await prisma.competitionEntry.findUnique({
    where: {
      competitionId_studentId: { competitionId: id, studentId: session.user.id },
    },
  });

  const project =
    myEntry?.projectId != null
      ? await prisma.project.findUnique({
          where: { id: myEntry.projectId },
          select: { id: true, title: true },
        })
      : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <CompetitionArenaClient
        competitionId={id}
        competition={{
          title: competition.title,
          description: competition.description,
          type: competition.type,
          scope: competition.scope,
          status: competition.status,
          startDate: competition.startDate.toISOString(),
          endDate: competition.endDate.toISOString(),
          rules: competition.rules,
          maxParticipants: competition.maxParticipants,
          entryCount: competition._count.entries,
        }}
        myEntry={myEntry ? {
          id: myEntry.id,
          projectId: myEntry.projectId,
          submittedAt: myEntry.submittedAt?.toISOString() ?? null,
          score: myEntry.score,
          rank: myEntry.rank,
          feedback: myEntry.feedback,
          project: project ?? null,
        } : null}
        userId={session.user.id}
      />
    </div>
  );
}
