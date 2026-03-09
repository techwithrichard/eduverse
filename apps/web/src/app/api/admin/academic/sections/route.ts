/**
 * POST: add a section to an existing class (GradeLevel).
 * Body: { gradeLevelId, branchId, name, capacity?, room? }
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

export async function POST(req: Request) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { gradeLevelId: string; branchId: string; name: string; capacity?: number; room?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { gradeLevelId, branchId, name } = body;
  if (!gradeLevelId || !branchId || !name?.trim()) {
    return NextResponse.json({ error: "gradeLevelId, branchId, and name required" }, { status: 400 });
  }

  const gradeLevel = await prisma.gradeLevel.findFirst({
    where: { id: gradeLevelId, academicYear: { institutionId } },
    include: { sections: { where: { branchId }, select: { id: true } } },
  });
  if (!gradeLevel) return NextResponse.json({ error: "Class not found" }, { status: 404 });

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, institutionId },
  });
  if (!branch) return NextResponse.json({ error: "Branch (school) not found" }, { status: 404 });

  const existing = await prisma.section.findFirst({
    where: { gradeLevelId, branchId, name: name.trim() },
  });
  if (existing) return NextResponse.json({ error: "A section with this name already exists in this class" }, { status: 409 });

  const maxSeq = await prisma.section.findFirst({
    where: { gradeLevelId },
    orderBy: { sequence: "desc" },
    select: { sequence: true },
  });
  const sequence = (maxSeq?.sequence ?? -1) + 1;

  const section = await prisma.section.create({
    data: {
      gradeLevelId,
      branchId,
      name: name.trim(),
      maxCapacity: typeof body.capacity === "number" && body.capacity > 0 ? body.capacity : 30,
      room: typeof body.room === "string" ? body.room.trim() || null : null,
      sequence,
    },
  });

  return NextResponse.json({
    id: section.id,
    name: section.name,
    gradeLevelId: section.gradeLevelId,
    branchId: section.branchId,
    maxCapacity: section.maxCapacity,
    room: section.room,
    sequence: section.sequence,
  });
}
