/**
 * GET /api/admin/export/audit?format=csv|json&from=&to=&action=&userId= — export audit log (School Admin).
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const MAX_EXPORT = 10000;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const institutionId = session.user.institutionId as string;
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "json" ? "json" : "csv";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const action = searchParams.get("action")?.trim();
  const userId = searchParams.get("userId")?.trim();

  const where: { user?: { institutionId: string; id?: string }; action?: string; createdAt?: { gte?: Date; lte?: Date } } = {
    user: userId ? { institutionId, id: userId } : { institutionId },
  };
  if (action) where.action = action;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const logs = await prisma.auditLog.findMany({
    where,
    include: { user: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
    take: MAX_EXPORT,
  });

  const rows = logs.map((l) => ({
    id: l.id,
    userId: l.userId,
    userEmail: l.user?.email ?? "",
    action: l.action,
    resource: l.resource,
    resourceId: l.resourceId ?? "",
    details: JSON.stringify(l.details ?? {}),
    ipAddress: l.ipAddress ?? "",
    createdAt: l.createdAt.toISOString(),
  }));

  if (format === "json") {
    return NextResponse.json(rows);
  }

  const headers = ["id", "userId", "userEmail", "action", "resource", "resourceId", "details", "ipAddress", "createdAt"];
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = String((r as Record<string, string>)[h] ?? "");
          return v.includes(",") || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(",")
    ),
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
