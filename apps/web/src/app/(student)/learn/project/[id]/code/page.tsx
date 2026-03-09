import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { CodeWorkspaceClient } from "../code-workspace-client";

type Profile = { dateOfBirth?: string | null };

function learnerLevelFromProfile(profile: Profile | undefined): "blocks" | "blocks-and-code" | "text" | "full-ide" {
  const dob = profile?.dateOfBirth;
  if (!dob) return "blocks-and-code";
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  if (age <= 8) return "blocks";
  if (age <= 11) return "blocks-and-code";
  if (age < 15) return "text";
  return "full-ide";
}

export default async function ProjectCodePage({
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
  const profile = session.user.profile as Profile | undefined;
  const learnerLevel = learnerLevelFromProfile(profile);
  return (
    <CodeWorkspaceClient
      projectId={project.id}
      learnerLevel={learnerLevel}
    />
  );
}
