/**
 * PATCH/DELETE /api/admin/branches/[id]/streams/[streamId] — single stream.
 * PATCH body: { name?, sequence? }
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; streamId: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id: branchId, streamId } = await params;
  const stream = await prisma.stream.findFirst({
    where: { id: streamId, branch: { id: branchId, institutionId } },
  });
  if (!stream) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const updates: { name?: string; sequence?: number } = {};
  if (typeof body.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "name cannot be empty" }, { status: 400 });
    const existing = await prisma.stream.findUnique({
      where: { branchId_name: { branchId, name } },
    });
    if (existing && existing.id !== streamId) {
      return NextResponse.json({ error: "A stream with this name already exists in this school" }, { status: 409 });
    }
    updates.name = name;
  }
  if (typeof body.sequence === "number") updates.sequence = body.sequence;

  const updated = await prisma.stream.update({
    where: { id: streamId },
    data: updates,
  });
  return NextResponse.json({ id: updated.id, name: updated.name, sequence: updated.sequence });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; streamId: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id: branchId, streamId } = await params;
  const stream = await prisma.stream.findFirst({
    where: { id: streamId, branch: { id: branchId, institutionId } },
    include: { _count: { select: { sections: true } } },
  });
  if (!stream) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (stream._count.sections > 0) {
    return NextResponse.json(
      { error: "Cannot delete a stream that has sections. Reassign or remove sections first." },
      { status: 400 }
    );
  }

  await prisma.stream.delete({ where: { id: streamId } });
  return NextResponse.json({ ok: true });
}
