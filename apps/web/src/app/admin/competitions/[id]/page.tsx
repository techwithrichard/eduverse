import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { CompetitionDetailClient } from "./competition-detail-client";

type Props = { params: Promise<{ id: string }> };

export default async function AdminCompetitionDetailPage({ params }: Props) {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;

  const competition = await prisma.competition.findUnique({
    where: { id },
    include: { _count: { select: { entries: true } } },
  });
  if (!competition) {
    redirect("/admin/competitions");
  }

  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isCreator = competition.creatorId === session.user.id;
  if (!isAdmin && !isCreator) {
    redirect("/admin/competitions");
  }

  return (
    <CompetitionDetailClient
      competitionId={id}
      initialCompetition={{
        id: competition.id,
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
    />
  );
}
