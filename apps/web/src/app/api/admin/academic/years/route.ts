/**
 * GET: list academic years for the institution (for Classes & Enrollment).
 * POST: create a new academic year. Body: { name, startDate, endDate }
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

  const years = await prisma.academicYear.findMany({
    where: { institutionId },
    orderBy: { startDate: "desc" },
    include: {
      _count: {
        select: { gradeLevels: true, enrollments: true },
      },
    },
  });

  return NextResponse.json(
    years.map((y) => ({
      id: y.id,
      name: y.name,
      startDate: y.startDate.toISOString().slice(0, 10),
      endDate: y.endDate.toISOString().slice(0, 10),
      isCurrent: y.isCurrent,
      status: y.status,
      classCount: y._count.gradeLevels,
      enrollmentCount: y._count.enrollments,
    }))
  );
}

export async function POST(req: Request) {
  const institutionId = requireAdmin(await getServerSession(authOptions));
  if (!institutionId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { name: string; startDate: string; endDate: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const startDate = body.startDate ? new Date(body.startDate) : null;
  const endDate = body.endDate ? new Date(body.endDate) : null;
  if (!startDate || isNaN(startDate.getTime())) return NextResponse.json({ error: "Valid startDate required" }, { status: 400 });
  if (!endDate || isNaN(endDate.getTime())) return NextResponse.json({ error: "Valid endDate required" }, { status: 400 });
  if (endDate <= startDate) return NextResponse.json({ error: "endDate must be after startDate" }, { status: 400 });

  const existing = await prisma.academicYear.findUnique({
    where: { institutionId_name: { institutionId, name } },
  });
  if (existing) return NextResponse.json({ error: "An academic year with this name already exists" }, { status: 409 });

  const year = await prisma.academicYear.create({
    data: {
      institutionId,
      name,
      startDate,
      endDate,
      isCurrent: false,
      status: "ACTIVE",
    },
  });
  return NextResponse.json({
    id: year.id,
    name: year.name,
    startDate: year.startDate.toISOString().slice(0, 10),
    endDate: year.endDate.toISOString().slice(0, 10),
    isCurrent: year.isCurrent,
    status: year.status,
  });
}
