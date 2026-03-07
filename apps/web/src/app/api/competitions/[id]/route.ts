import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { CompetitionScope, CompetitionStatus } from "@prisma/client";

/**
 * GET /api/competitions/[id] — competition detail + current user's entry if any
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const competition = await prisma.competition.findUnique({
    where: { id },
    include: {
      institution: { select: { name: true } },
      _count: { select: { entries: true } },
    },
  });
  if (!competition) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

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

  return NextResponse.json({
    ...competition,
    startDate: competition.startDate.toISOString(),
    endDate: competition.endDate.toISOString(),
    entryCount: competition._count.entries,
    institutionName: competition.institution?.name,
    myEntry: myEntry
      ? {
          id: myEntry.id,
          projectId: myEntry.projectId,
          submittedAt: myEntry.submittedAt?.toISOString() ?? null,
          score: myEntry.score,
          rank: myEntry.rank,
          feedback: myEntry.feedback,
          project,
        }
      : null,
  });
}

/**
 * PATCH /api/competitions/[id] — update (creator or admin), e.g. status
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

  const competition = await prisma.competition.findUnique({ where: { id } });
  if (!competition) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isCreator = competition.creatorId === session.user.id;
  if (!isAdmin && !isCreator) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const data: {
    title?: string;
    description?: string | null;
    status?: CompetitionStatus;
    startDate?: Date;
    endDate?: Date;
    rules?: unknown;
    maxParticipants?: number | null;
    scope?: CompetitionScope;
  } = {};
  if (typeof body.title === "string") data.title = body.title.trim();
  if (body.description !== undefined) data.description = body.description;
  if (typeof body.status === "string" && ["DRAFT", "OPEN", "IN_PROGRESS", "JUDGING", "CLOSED"].includes(body.status)) {
    data.status = body.status as CompetitionStatus;
  }
  if (body.startDate) data.startDate = new Date(body.startDate);
  if (body.endDate) data.endDate = new Date(body.endDate);
  if (body.rules !== undefined) data.rules = body.rules;
  if (body.maxParticipants !== undefined) data.maxParticipants = body.maxParticipants;
  if (typeof body.scope === "string" && ["CLASS", "GRADE", "SCHOOL", "DISTRICT", "GLOBAL"].includes(body.scope)) {
    data.scope = body.scope as CompetitionScope;
  }

  const updated = await prisma.competition.update({
    where: { id },
    data,
  });
  return NextResponse.json({
    ...updated,
    startDate: updated.startDate.toISOString(),
    endDate: updated.endDate.toISOString(),
  });
}
