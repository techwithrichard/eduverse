/**
 * GET /api/admin/branches — list schools (branches) for the institution.
 * POST /api/admin/branches — create a school (branch). Body: { name, location?, timezone? }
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

export async function GET() {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const branches = await prisma.branch.findMany({
    where: { institutionId },
    orderBy: { name: "asc" },
    include: {
      streams: { orderBy: [{ sequence: "asc" }, { name: "asc" }] },
      _count: { select: { sections: true } },
    },
  });

  return NextResponse.json(
    branches.map((b) => ({
      id: b.id,
      name: b.name,
      location: b.location,
      timezone: b.timezone,
      streams: b.streams,
      sectionCount: b._count.sections,
    }))
  );
}

export async function POST(req: Request) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const existing = await prisma.branch.findUnique({
    where: { institutionId_name: { institutionId, name } },
  });
  if (existing) return NextResponse.json({ error: "A school with this name already exists" }, { status: 409 });

  const branch = await prisma.branch.create({
    data: {
      institutionId,
      name,
      location: typeof body.location === "string" ? body.location.trim() || null : null,
      timezone: typeof body.timezone === "string" ? body.timezone.trim() || "UTC" : "UTC",
    },
  });
  return NextResponse.json({ id: branch.id, name: branch.name, location: branch.location, timezone: branch.timezone });
}
