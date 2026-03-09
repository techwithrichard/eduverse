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
    dueDate: project.dueDate?.toISOString() ?? null,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    submittedAt: (project as { submittedAt?: Date }).submittedAt?.toISOString() ?? null,
    submissionAttachmentUrl: (project as { submissionAttachmentUrl?: string }).submissionAttachmentUrl ?? null,
    submissionAttachmentName: (project as { submissionAttachmentName?: string }).submissionAttachmentName ?? null,
    submissionAttachmentMime: (project as { submissionAttachmentMime?: string }).submissionAttachmentMime ?? null,
    submissionScore: (project as { submissionScore?: number }).submissionScore ?? null,
    submissionFeedback: (project as { submissionFeedback?: string }).submissionFeedback ?? null,
    submissionSummary: (project as { submissionSummary?: string }).submissionSummary ?? null,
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
  if (body.dueDate !== undefined) {
    updates.dueDate = body.dueDate === null || body.dueDate === "" ? null : new Date(body.dueDate);
  }
  if (body.content !== undefined && body.content !== null) {
    updates.content = body.content;
  }
  if (session.user.id === project.studentId) {
    if (body.submittedAt !== undefined) updates.submittedAt = body.submittedAt ? new Date(body.submittedAt) : null;
    if (body.submissionAttachmentUrl !== undefined) updates.submissionAttachmentUrl = body.submissionAttachmentUrl ?? null;
    if (body.submissionAttachmentName !== undefined) updates.submissionAttachmentName = body.submissionAttachmentName ?? null;
    if (body.submissionAttachmentMime !== undefined) updates.submissionAttachmentMime = body.submissionAttachmentMime ?? null;
    if (body.submissionSummary !== undefined) updates.submissionSummary = body.submissionSummary ?? null;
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
