import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * PATCH: set user's primary role (replaces first UserRole for that user in this institution).
 */
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { userId: string; roleId: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.userId || !body.roleId) {
    return NextResponse.json({ error: "userId and roleId required" }, { status: 400 });
  }

  const institutionId = session.user.institutionId;
  const [user, role] = await Promise.all([
    prisma.user.findFirst({
      where: { id: body.userId, institutionId },
      include: { userRoles: true },
    }),
    prisma.role.findFirst({
      where: { id: body.roleId, institutionId },
    }),
  ]);
  if (!user || !role) return NextResponse.json({ error: "User or role not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId: user.id } }),
    prisma.userRole.create({
      data: { userId: user.id, roleId: role.id },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
