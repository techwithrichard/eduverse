import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { DocumentProjectView } from "../document-project-view";

export default async function ProjectDocPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  const { id } = await params;
  const project = await prisma.project.findFirst({
    where: { id, studentId: session.user.id },
  });
  if (!project) redirect("/learn");
  return (
    <DocumentProjectView
      projectId={project.id}
      title={project.title}
      description={project.description ?? null}
      type={project.type}
      dueDate={project.dueDate?.toISOString() ?? null}
      initialContent={project.content}
    />
  );
}
