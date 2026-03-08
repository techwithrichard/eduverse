/**
 * GET /api/admin/branches/[id]/streams — list streams for a school.
 * POST /api/admin/branches/[id]/streams — create stream. Body: { name, sequence? }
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
      streams: { orderBy: [{ sequence: "asc" }, { name: "asc" }], include: { _count: { select: { sections: true } } } },
    },
  });
  if (!branch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(
    branch.streams.map((s) => ({ id: s.id, name: s.name, sequence: s.sequence, sectionCount: s._count.sections }))
  );
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const branch = await prisma.branch.findFirst({ where: { id, institutionId } });
  if (!branch) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const existing = await prisma.stream.findUnique({
    where: { branchId_name: { branchId: id, name } },
  });
  if (existing) return NextResponse.json({ error: "A stream with this name already exists in this school" }, { status: 409 });

  const maxSeq = await prisma.stream
    .aggregate({ where: { branchId: id }, _max: { sequence: true } })
    .then((r) => r._max.sequence ?? -1);
  const sequence = typeof body.sequence === "number" ? body.sequence : maxSeq + 1;

  const stream = await prisma.stream.create({
    data: { branchId: id, name, sequence },
  });
  return NextResponse.json({ id: stream.id, name: stream.name, sequence: stream.sequence });
}
