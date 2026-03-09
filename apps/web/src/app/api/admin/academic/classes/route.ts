/**
 * POST: create a class (GradeLevel) with optional sections.
 * Body: { academicYearId, name, classType?, description?, branchId, sections?: [{ name, capacity?, room? }] }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { ClassType } from "@prisma/client";

function requireAdmin(session: unknown) {
  const s = session as { user?: { id?: string; roleNames?: string[]; institutionId?: string } } | null;
  if (!s?.user?.id || !s.user.roleNames?.includes("School Admin")) return null;
  return s.user.institutionId as string;
}

export async function POST(req: Request) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: {
    academicYearId: string;
    name: string;
    classType?: string;
    description?: string;
    branchId: string;
    sections?: { name: string; capacity?: number; room?: string }[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { academicYearId, name, branchId } = body;
  if (!academicYearId || !name?.trim()) return NextResponse.json({ error: "academicYearId and name required" }, { status: 400 });
  if (!branchId) return NextResponse.json({ error: "branchId required" }, { status: 400 });

  const validClassTypes: ClassType[] = ["GRADE_BASED", "STREAM_BASED", "CUSTOM"];
  const classType = body.classType && validClassTypes.includes(body.classType as ClassType)
    ? (body.classType as ClassType)
    : "GRADE_BASED";

  const year = await prisma.academicYear.findFirst({
    where: { id: academicYearId, institutionId },
  });
  if (!year) return NextResponse.json({ error: "Academic year not found" }, { status: 404 });

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, institutionId },
  });
  if (!branch) return NextResponse.json({ error: "Branch (school) not found" }, { status: 404 });

  const maxSeq = await prisma.gradeLevel.findFirst({
    where: { academicYearId },
    orderBy: { sequence: "desc" },
    select: { sequence: true },
  });
  const sequence = (maxSeq?.sequence ?? -1) + 1;

  const sectionsInput = Array.isArray(body.sections) ? body.sections : [];
  const sectionsValid = sectionsInput.every(
    (s) => typeof s === "object" && s !== null && typeof (s as { name?: string }).name === "string" && (s as { name: string }).name.trim()
  );
  if (!sectionsValid && sectionsInput.length > 0) return NextResponse.json({ error: "Each section must have a name" }, { status: 400 });

  const result = await prisma.$transaction(async (tx) => {
    const gradeLevel = await tx.gradeLevel.create({
      data: {
        academicYearId,
        name: name.trim(),
        sequence,
        classType,
        description: typeof body.description === "string" ? body.description.trim() || null : null,
      },
    });

    const createdSections: { id: string; name: string; maxCapacity: number; room: string | null }[] = [];
    for (let i = 0; i < sectionsInput.length; i++) {
      const s = sectionsInput[i] as { name: string; capacity?: number; room?: string };
      const sec = await tx.section.create({
        data: {
          gradeLevelId: gradeLevel.id,
          branchId,
          name: s.name.trim(),
          maxCapacity: typeof s.capacity === "number" && s.capacity > 0 ? s.capacity : 30,
          room: typeof s.room === "string" ? s.room.trim() || null : null,
          sequence: i,
        },
      });
      createdSections.push({
        id: sec.id,
        name: sec.name,
        maxCapacity: sec.maxCapacity,
        room: sec.room,
      });
    }

    return { gradeLevel, sections: createdSections };
  });

  return NextResponse.json({
    id: result.gradeLevel.id,
    name: result.gradeLevel.name,
    academicYearId: result.gradeLevel.academicYearId,
    sequence: result.gradeLevel.sequence,
    classType: result.gradeLevel.classType,
    description: result.gradeLevel.description,
    sections: result.sections,
  });
}
