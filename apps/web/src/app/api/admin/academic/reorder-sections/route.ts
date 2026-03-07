import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * PATCH: reorder sections within a grade.
 * Body: { gradeLevelId, sectionIds: string[] } — order of section ids is the new display order.
 */
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;

  let body: { gradeLevelId: string; sectionIds: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { gradeLevelId, sectionIds } = body;
  if (!gradeLevelId || !Array.isArray(sectionIds)) {
    return NextResponse.json({ error: "gradeLevelId and sectionIds required" }, { status: 400 });
  }

  const grade = await prisma.gradeLevel.findFirst({
    where: { id: gradeLevelId, academicYear: { institutionId } },
  });
  if (!grade) return NextResponse.json({ error: "Grade level not found" }, { status: 404 });

  await prisma.$transaction(
    sectionIds.map((id, index) =>
      prisma.section.update({
        where: { id },
        data: { sequence: index },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
