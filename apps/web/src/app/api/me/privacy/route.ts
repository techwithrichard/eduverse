/**
 * GET /api/me/privacy — current user privacy settings.
 * PATCH /api/me/privacy — update privacy (defaultProjectVisibility, leaderboardVisibility, etc.).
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

  let row = await prisma.privacySetting.findUnique({
    where: { userId: session.user.id },
  });
  if (!row) {
    row = await prisma.privacySetting.create({
      data: {
        userId: session.user.id,
        parentalConsents: {},
      },
    });
  }

  const parentalConsents = (row.parentalConsents as Record<string, unknown>) ?? {};
  return NextResponse.json({
    defaultProjectVisibility: row.defaultProjectVisibility,
    leaderboardVisibility: row.leaderboardVisibility,
    allowPeerMessaging: row.allowPeerMessaging,
    allowPortfolioPublic: row.allowPortfolioPublic,
    parentalConsents,
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const visibilityValues = ["PRIVATE", "CLASS", "GRADE", "SCHOOL", "DISTRICT", "PUBLIC"];
  const leaderboardValues = ["ANONYMOUS", "INITIALS", "USERNAME", "REAL_NAME"];

  const data: Record<string, unknown> = {};
  if (visibilityValues.includes(body.defaultProjectVisibility)) {
    data.defaultProjectVisibility = body.defaultProjectVisibility;
  }
  if (leaderboardValues.includes(body.leaderboardVisibility)) {
    data.leaderboardVisibility = body.leaderboardVisibility;
  }
  if (typeof body.allowPeerMessaging === "boolean") {
    data.allowPeerMessaging = body.allowPeerMessaging;
  }
  if (typeof body.allowPortfolioPublic === "boolean") {
    data.allowPortfolioPublic = body.allowPortfolioPublic;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const existing = await prisma.privacySetting.findUnique({
    where: { userId: session.user.id },
  });
  if (existing) {
    await prisma.privacySetting.update({
      where: { userId: session.user.id },
      data: data as { defaultProjectVisibility?: string; leaderboardVisibility?: string; allowPeerMessaging?: boolean; allowPortfolioPublic?: boolean },
    });
  } else {
    await prisma.privacySetting.create({
      data: {
        userId: session.user.id,
        parentalConsents: {},
        defaultProjectVisibility: (data.defaultProjectVisibility as string) ?? "PRIVATE",
        leaderboardVisibility: (data.leaderboardVisibility as string) ?? "USERNAME",
        allowPeerMessaging: (data.allowPeerMessaging as boolean) ?? false,
        allowPortfolioPublic: (data.allowPortfolioPublic as boolean) ?? false,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
