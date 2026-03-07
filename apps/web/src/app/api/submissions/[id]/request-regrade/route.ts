import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

/**
 * POST /api/submissions/[id]/request-regrade — student requests regrade (requirements 6.3)
 */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const submission = await prisma.submission.findUnique({
    where: { id },
    select: { studentId: true, content: true, status: true },
  });
  if (!submission) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (submission.studentId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (submission.status !== "GRADED" && submission.status !== "RETURNED") {
    return NextResponse.json(
      { error: "Can only request regrade for graded submissions" },
      { status: 400 }
    );
  }

  const content = (submission.content as Record<string, unknown>) ?? {};
  const updatedContent = {
    ...content,
    regradeRequestedAt: new Date().toISOString(),
  };

  await prisma.submission.update({
    where: { id },
    data: {
      content: updatedContent,
      status: "SUBMITTED",
    },
  });

  return NextResponse.json({ ok: true, message: "Regrade requested" });
}
