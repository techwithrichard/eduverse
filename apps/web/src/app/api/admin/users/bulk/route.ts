/**
 * POST /api/admin/users/bulk — bulk deactivate users (School Admin).
 * Body: { action: "deactivate", userIds: string[] }
 * Single DB update instead of N PATCH requests.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const MAX_BULK = 200;

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { action?: string; userIds?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.action !== "deactivate" || !Array.isArray(body.userIds) || body.userIds.length === 0) {
    return NextResponse.json(
      { error: "action 'deactivate' and non-empty userIds array required" },
      { status: 400 }
    );
  }
  const userIds = [...new Set(body.userIds)].slice(0, MAX_BULK);

  const { count } = await prisma.user.updateMany({
    where: { id: { in: userIds }, institutionId },
    data: { status: "ARCHIVED" },
  });

  return NextResponse.json({ ok: true, deactivated: count });
}
