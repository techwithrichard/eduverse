/**
 * GET /api/admin/audit-logs — query audit log (School Admin).
 * Query: from?, to?, action?, userId?, limit?, cursor?
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const institutionId = session.user.institutionId as string;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const action = searchParams.get("action")?.trim();
  const userId = searchParams.get("userId")?.trim();
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 200);
  const cursor = searchParams.get("cursor") ?? undefined;

  const where: Parameters<typeof prisma.auditLog.findMany>[0]["where"] = {
    user: userId ? { institutionId, id: userId } : { institutionId },
  };
  if (action) where.action = action;
  if (from || to) {
    where.createdAt = {};
    if (from) (where.createdAt as { gte?: Date }).gte = new Date(from);
    if (to) (where.createdAt as { lte?: Date }).lte = new Date(to);
  }

  const logs = await prisma.auditLog.findMany({
    where,
    include: { user: { select: { email: true, profile: true } } },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
  });

  const hasMore = logs.length > limit;
  const nodes = hasMore ? logs.slice(0, limit) : logs;
  const nextCursor = hasMore ? nodes[nodes.length - 1]?.id : null;

  const list = nodes.map((l) => {
    const profile = (l.user?.profile as { firstName?: string; lastName?: string }) ?? {};
    const name = ([profile.firstName, profile.lastName].filter(Boolean).join(" ") || l.user?.email) ?? "";
    return {
      id: l.id,
      userId: l.userId,
      userEmail: l.user?.email ?? "",
      userName: name,
      action: l.action,
      resource: l.resource,
      resourceId: l.resourceId,
      details: l.details,
      ipAddress: l.ipAddress,
      createdAt: l.createdAt.toISOString(),
    };
  });

  return NextResponse.json({ logs: list, nextCursor });
}
