/**
 * GET /api/admin/export/users?format=csv|json — export users list (School Admin).
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const MAX_EXPORT = 5000;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const institutionId = session.user.institutionId as string;
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "json" ? "json" : "csv";

  const users = await prisma.user.findMany({
    where: { institutionId, status: { not: "ARCHIVED" } },
    select: {
      id: true,
      email: true,
      profile: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      userRoles: { include: { role: { select: { name: true } } } },
    },
    orderBy: { email: "asc" },
    take: MAX_EXPORT,
  });

  const rows = users.map((u) => {
    const profile = (u.profile as { firstName?: string; lastName?: string }) ?? {};
    return {
      id: u.id,
      email: u.email,
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      status: u.status,
      roles: u.userRoles.map((ur) => ur.role.name).join(";"),
      lastLoginAt: u.lastLoginAt?.toISOString() ?? "",
      createdAt: u.createdAt.toISOString(),
    };
  });

  if (format === "json") {
    return NextResponse.json(rows);
  }

  const headers = ["id", "email", "firstName", "lastName", "status", "roles", "lastLoginAt", "createdAt"];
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
      "Content-Disposition": `attachment; filename="users-export-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
