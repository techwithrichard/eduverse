import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { Prisma } from "@eduverse/database";

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const isAdmin = session.user.roleNames?.includes("School Admin");
  if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { roleId: string; permissions: unknown[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.roleId || !Array.isArray(body.permissions)) {
    return NextResponse.json({ error: "roleId and permissions required" }, { status: 400 });
  }

  const role = await prisma.role.findFirst({
    where: { id: body.roleId, institutionId: session.user.institutionId },
  });
  if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });

  await prisma.role.update({
    where: { id: body.roleId },
    data: { permissions: body.permissions as Prisma.InputJsonValue },
  });
  return NextResponse.json({ ok: true });
}
