import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { CompetitionScope, CompetitionStatus, CompetitionType } from "@prisma/client";

/**
 * GET /api/competitions?scope=...&status=...&type=...
 * List competitions (admin: all in institution; student: eligible by scope)
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") as CompetitionScope | null;
  const status = searchParams.get("status") as CompetitionStatus | null;
  const type = searchParams.get("type") as CompetitionType | null;
  const institutionId = session.user.institutionId as string | undefined;

  const isAdmin = session.user.roleNames?.includes("School Admin");
  const where: {
    institutionId?: string;
    scope?: CompetitionScope;
    status?: CompetitionStatus;
    type?: CompetitionType;
  } = {};
  if (institutionId) where.institutionId = institutionId;
  if (scope) where.scope = scope;
  if (status) where.status = status;
  if (type) where.type = type;

  const competitions = await prisma.competition.findMany({
    where,
    include: {
      _count: { select: { entries: true } },
      institution: { select: { name: true } },
    },
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json(
    competitions.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      type: c.type,
      scope: c.scope,
      status: c.status,
      startDate: c.startDate.toISOString(),
      endDate: c.endDate.toISOString(),
      maxParticipants: c.maxParticipants,
      teamSize: c.teamSize,
      entryCount: c._count.entries,
      institutionName: c.institution?.name,
    }))
  );
}

/**
 * POST /api/competitions — create (admin or teacher)
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const institutionId = session.user.institutionId as string | undefined;
  if (!institutionId) {
    return NextResponse.json({ error: "No institution" }, { status: 403 });
  }
  const isAdmin = session.user.roleNames?.includes("School Admin");
  const isTeacher = session.user.roleNames?.includes("Teacher");
  if (!isAdmin && !isTeacher) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim() || "Untitled" : "Untitled";
  const description = typeof body.description === "string" ? body.description : null;
  const type = typeof body.type === "string" && ["CODE_GOLF", "GAME_JAM", "HACKATHON", "ALGORITHM_BATTLE"].includes(body.type)
    ? (body.type as CompetitionType)
    : "ALGORITHM_BATTLE";
  const scope = typeof body.scope === "string" && ["CLASS", "GRADE", "SCHOOL", "DISTRICT", "GLOBAL"].includes(body.scope)
    ? (body.scope as CompetitionScope)
    : "SCHOOL";
  const startDate = body.startDate ? new Date(body.startDate) : new Date();
  const endDate = body.endDate ? new Date(body.endDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const rules = body.rules && typeof body.rules === "object" ? body.rules : null;
  const maxParticipants = typeof body.maxParticipants === "number" ? body.maxParticipants : null;
  const teamSize = typeof body.teamSize === "number" && body.teamSize >= 1 ? body.teamSize : 1;

  const competition = await prisma.competition.create({
    data: {
      institutionId,
      creatorId: session.user.id,
      title,
      description,
      type,
      scope,
      status: "DRAFT",
      startDate,
      endDate,
      rules,
      maxParticipants,
      teamSize,
    },
  });

  return NextResponse.json({
    id: competition.id,
    title: competition.title,
    status: competition.status,
    startDate: competition.startDate.toISOString(),
    endDate: competition.endDate.toISOString(),
  });
}
