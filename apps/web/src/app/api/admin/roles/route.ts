/**
 * POST /api/admin/roles — create a new role (School Admin).
 * Body: { name: string, templateId?: string }
 * If templateId is provided, permissions are copied from that template.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import { getTemplateById } from "@/lib/rbac-templates";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const institutionId = session.user.institutionId as string;
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "name required" }, { status: 400 });
  }

  const existing = await prisma.role.findUnique({
    where: { institutionId_name: { institutionId, name } },
  });
  if (existing) {
    return NextResponse.json({ error: "Role with this name already exists" }, { status: 409 });
  }

  let permissions: unknown[] = [];
  if (typeof body.templateId === "string") {
    const template = getTemplateById(body.templateId);
    if (template) permissions = template.permissions;
  }

  const maxLevel = await prisma.role
    .aggregate({ where: { institutionId }, _max: { hierarchyLevel: true } })
    .then((r) => r._max.hierarchyLevel ?? 0);

  const role = await prisma.role.create({
    data: {
      institutionId,
      name,
      isSystemRole: false,
      permissions,
      hierarchyLevel: maxLevel + 1,
    },
  });

  return NextResponse.json({
    id: role.id,
    name: role.name,
    permissions: role.permissions,
    hierarchyLevel: role.hierarchyLevel,
  });
}
