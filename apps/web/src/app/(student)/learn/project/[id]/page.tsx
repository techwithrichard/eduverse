import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { ProjectOverviewClient } from "./project-overview-client";

const CODING_TYPES = ["SCRATCH", "BLOCKLY", "PYTHON", "JAVASCRIPT", "JAVA", "CPP", "ROBOTICS"];

export default async function ProjectPage({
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
  const p = project as typeof project & {
    submittedAt?: Date | null;
    submissionAttachmentUrl?: string | null;
    submissionAttachmentName?: string | null;
    submissionAttachmentMime?: string | null;
    submissionScore?: number | null;
    submissionFeedback?: string | null;
    submissionSummary?: string | null;
  };
  return (
    <ProjectOverviewClient
      projectId={project.id}
      projectType={project.type}
      isCoding={CODING_TYPES.includes(project.type)}
      title={project.title}
      description={project.description ?? null}
      dueDate={project.dueDate?.toISOString() ?? null}
      submittedAt={p.submittedAt?.toISOString() ?? null}
      submissionAttachmentUrl={p.submissionAttachmentUrl ?? null}
      submissionAttachmentName={p.submissionAttachmentName ?? null}
      submissionScore={p.submissionScore ?? null}
      submissionFeedback={p.submissionFeedback ?? null}
      submissionSummary={p.submissionSummary ?? null}
    />
  );
}
