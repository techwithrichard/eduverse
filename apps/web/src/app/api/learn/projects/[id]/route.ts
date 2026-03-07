import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const project = await prisma.project.findFirst({
    where: { id, studentId: session.user.id },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: project.id,
    title: project.title,
    description: project.description,
    type: project.type,
    visibility: project.visibility,
    content: project.content,
    status: project.status,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const project = await prisma.project.findFirst({
    where: { id, studentId: session.user.id },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  const body = await req.json().catch(() => ({}));
  const updates: Record<string, unknown> = {};
  if (typeof body.title === "string") updates.title = body.title.trim() || project.title;
  if (typeof body.description === "string") updates.description = body.description;
  if (typeof body.visibility === "string" && ["PRIVATE", "CLASS", "GRADE", "SCHOOL", "DISTRICT", "PUBLIC"].includes(body.visibility)) {
    updates.visibility = body.visibility;
  }
  if (body.content !== undefined && body.content !== null) {
    updates.content = body.content;
  }
  const updated = await prisma.project.update({
    where: { id },
    data: updates as Parameters<typeof prisma.project.update>[0]["data"],
  });
  return NextResponse.json({
    id: updated.id,
    title: updated.title,
    content: updated.content,
    visibility: updated.visibility,
    updatedAt: updated.updatedAt.toISOString(),
  });
}
