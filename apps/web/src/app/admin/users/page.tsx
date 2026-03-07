import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { UsersPageClient } from "./users-page-client";
import { Suspense } from "react";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  const [roles, sections, branches] = await Promise.all([
    prisma.role.findMany({
      where: { institutionId },
      orderBy: { hierarchyLevel: "asc" },
    }),
    prisma.section.findMany({
      where: { branch: { institutionId } },
      include: { gradeLevel: { select: { name: true } } },
      orderBy: [{ gradeLevel: { sequence: "asc" } }, { name: "asc" }],
    }),
    prisma.branch.findMany({
      where: { institutionId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const sectionsForSelect = sections.map((s) => ({
    id: s.id,
    name: s.name,
    gradeLevel: { name: s.gradeLevel.name },
  }));

  return (
    <Suspense fallback={<div className="text-muted-foreground">Loading users…</div>}>
      <UsersPageClient
        roles={roles}
        sectionsForSelect={sectionsForSelect}
        branches={branches}
      />
    </Suspense>
  );
}
