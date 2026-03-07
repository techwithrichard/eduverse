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

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const projects = await prisma.project.findMany({
    where: { studentId: session.user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      type: true,
      visibility: true,
      updatedAt: true,
    },
  });
  return NextResponse.json(
    projects.map((p) => ({
      ...p,
      updatedAt: p.updatedAt.toISOString(),
    }))
  );
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim() || "Untitled Project" : "Untitled Project";
  const type = typeof body.type === "string" ? body.type : "JAVASCRIPT";
  const validTypes = ["SCRATCH", "BLOCKLY", "PYTHON", "JAVASCRIPT", "JAVA", "CPP", "ROBOTICS"];
  const projectType = validTypes.includes(type) ? type : "JAVASCRIPT";
  const content: { files?: Record<string, string>; blocklyXml?: string } = {
    files: { "main.js": "// Welcome to Eduverse Code!\nconsole.log('Hello, coder!');\n" },
  };
  const project = await prisma.project.create({
    data: {
      studentId: session.user.id,
      title,
      type: projectType,
      content,
    },
  });
  return NextResponse.json({
    id: project.id,
    title: project.title,
    type: project.type,
    content: project.content,
    visibility: project.visibility,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  });
}
