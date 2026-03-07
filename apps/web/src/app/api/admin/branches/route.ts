/**
 * GET /api/admin/branches — list branches for the institution (School Admin).
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const institutionId = session.user.institutionId as string;
  const branches = await prisma.branch.findMany({
    where: { institutionId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, location: true },
  });

  return NextResponse.json(branches);
}
