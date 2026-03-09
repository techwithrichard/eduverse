import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export type ProjectListItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  updatedAt: string;
};

const DEFAULT_PROJECTS_LIMIT = 100;
const MAX_PROJECTS_LIMIT = 200;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const limit = Math.min(
    Number(searchParams.get("limit")) || DEFAULT_PROJECTS_LIMIT,
    MAX_PROJECTS_LIMIT
  );
  const cursor = searchParams.get("cursor") ?? undefined;
  const projects = await prisma.project.findMany({
    where: { studentId: session.user.id },
    orderBy: { updatedAt: "desc" },
    take: limit + 1,
    skip: cursor ? 1 : 0,
    cursor: cursor ? { id: cursor } : undefined,
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      visibility: true,
      dueDate: true,
      status: true,
      updatedAt: true,
    },
  });
  const hasMore = projects.length > limit;
  const list = hasMore ? projects.slice(0, limit) : projects;
  const nextCursor = hasMore ? list[list.length - 1]?.id : null;
  const items = list.map((p) => ({
    ...p,
    dueDate: p.dueDate?.toISOString() ?? null,
    updatedAt: p.updatedAt.toISOString(),
  }));
  if (cursor) return NextResponse.json({ items, nextCursor });
  return NextResponse.json(items);
}

/**
 * POST: create a project (student's own). Due date is optional.
 * Any authenticated user can create a project; it is owned by their account.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Sign in to create a project." }, { status: 401 });
  }
  let body: { title?: string; description?: string; type?: string; dueDate?: string };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const title = typeof body.title === "string" ? body.title.trim() || "Untitled Project" : "Untitled Project";
  const description = typeof body.description === "string" ? body.description.trim() || null : null;
  const type = typeof body.type === "string" ? body.type : "JAVASCRIPT";
  const validTypes = ["SCRATCH", "BLOCKLY", "PYTHON", "JAVASCRIPT", "JAVA", "CPP", "ROBOTICS", "DOCUMENT", "PRESENTATION", "DESIGN", "SPREADSHEET"];
  const projectType = validTypes.includes(type) ? type : "JAVASCRIPT";
  let dueDate: Date | null = null;
  if (body.dueDate != null && body.dueDate !== "") {
    const d = new Date(body.dueDate);
    if (!isNaN(d.getTime())) dueDate = d;
  }

  const codingTypes = ["SCRATCH", "BLOCKLY", "PYTHON", "JAVASCRIPT", "JAVA", "CPP", "ROBOTICS"];
  const content: { files?: Record<string, string>; blocklyXml?: string } = codingTypes.includes(projectType)
    ? { files: { "main.js": "// Welcome to Eduverse Code!\nconsole.log('Hello, coder!');\n" } }
    : {};

  try {
    const project = await prisma.project.create({
      data: {
        studentId: userId,
        title,
        description: description ?? undefined,
        type: projectType,
        dueDate: dueDate ?? undefined,
        content,
      },
    });
    return NextResponse.json({
      id: project.id,
      title: project.title,
      type: project.type,
      dueDate: project.dueDate?.toISOString() ?? null,
      content: project.content,
      visibility: project.visibility,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error("Project create error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create project. Try again." },
      { status: 500 }
    );
  }
}
