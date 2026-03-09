/**
 * PATCH: set as current year, or archive year.
 * Body: { setCurrent?: boolean, archive?: boolean }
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
  { params }: { params: Promise<{ id: string }> }
) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const year = await prisma.academicYear.findFirst({
    where: { id, institutionId },
  });
  if (!year) return NextResponse.json({ error: "Academic year not found" }, { status: 404 });

  let body: { setCurrent?: boolean; archive?: boolean };
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  if (body.setCurrent === true) {
    await prisma.$transaction([
      prisma.academicYear.updateMany({
        where: { institutionId },
        data: { isCurrent: false },
      }),
      prisma.academicYear.update({
        where: { id },
        data: { isCurrent: true, status: "ACTIVE" },
      }),
    ]);
    return NextResponse.json({ ok: true, isCurrent: true });
  }

  if (body.archive === true) {
    await prisma.academicYear.update({
      where: { id },
      data: { isCurrent: false, status: "ARCHIVED" },
    });
    return NextResponse.json({ ok: true, archived: true });
  }

  return NextResponse.json({ error: "No action specified (setCurrent or archive)" }, { status: 400 });
}
