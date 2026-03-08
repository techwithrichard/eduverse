/**
 * GET/PATCH/DELETE /api/admin/branches/[id] — single school (branch).
 * PATCH body: { name?, location?, timezone? }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

function requireAdmin(session: unknown) {
  const s = session as { user?: { id?: string; roleNames?: string[]; institutionId?: string } } | null;
  if (!s?.user?.id || !s.user.roleNames?.includes("School Admin")) return null;
  return s.user.institutionId as string;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const branch = await prisma.branch.findFirst({
    where: { id, institutionId },
    include: {
      streams: { orderBy: [{ sequence: "asc" }, { name: "asc" }] },
      _count: { select: { sections: true } },
    },
  });
  if (!branch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    id: branch.id,
    name: branch.name,
    location: branch.location,
    timezone: branch.timezone,
    streams: branch.streams,
    sectionCount: branch._count.sections,
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const branch = await prisma.branch.findFirst({ where: { id, institutionId } });
  if (!branch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const updates: { name?: string; location?: string | null; timezone?: string } = {};
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "name cannot be empty" }, { status: 400 });
    const existing = await prisma.branch.findUnique({
      where: { institutionId_name: { institutionId, name } },
    });
    if (existing && existing.id !== id) {
      return NextResponse.json({ error: "A school with this name already exists" }, { status: 409 });
    }
    updates.name = name;
  }
  if (typeof body.location === "string") updates.location = body.location.trim() || null;
  if (typeof body.timezone === "string") updates.timezone = body.timezone.trim() || "UTC";

  const updated = await prisma.branch.update({
    where: { id },
    data: updates,
  });
  return NextResponse.json({ id: updated.id, name: updated.name, location: updated.location, timezone: updated.timezone });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const branch = await prisma.branch.findFirst({
    where: { id, institutionId },
    include: { _count: { select: { sections: true } } },
  });
  if (!branch) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (branch._count.sections > 0) {
    return NextResponse.json(
      { error: "Cannot delete a school that has sections. Move or remove sections first." },
      { status: 400 }
    );
  }

  await prisma.branch.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
