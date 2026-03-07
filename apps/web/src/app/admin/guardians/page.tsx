import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { prisma } from "@eduverse/database";
import { GuardiansClient } from "./guardians-client";

export default async function AdminGuardiansPage() {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }

  const institutionId = session.user.institutionId as string;
  const links = await prisma.guardianStudent.findMany({
    where: {
      guardian: { institutionId },
      student: { institutionId },
    },
    include: {
      guardian: {
        select: {
          id: true,
          email: true,
          profile: true,
        },
      },
      student: {
        select: {
          id: true,
          email: true,
          profile: true,
        },
      },
    },
    orderBy: { id: "asc" },
  });

  const users = await prisma.user.findMany({
    where: { institutionId, status: { not: "ARCHIVED" } },
    select: { id: true, email: true, profile: true },
    orderBy: { email: "asc" },
  });

  const gPro = (p: unknown) => (p as { firstName?: string; lastName?: string } | null) ?? {};
  const linkList = links.map((l) => {
    const g = gPro(l.guardian.profile);
    const s = gPro(l.student.profile);
    return {
      id: l.id,
      guardianId: l.guardianId,
      guardianName: [g.firstName, g.lastName].filter(Boolean).join(" ") || l.guardian.email,
      guardianEmail: l.guardian.email,
      studentId: l.studentId,
      studentName: [s.firstName, s.lastName].filter(Boolean).join(" ") || l.student.email,
      studentEmail: l.student.email,
      relationship: l.relationship,
      canViewGrades: l.canViewGrades,
      canViewPortfolio: l.canViewPortfolio,
      canCommunicate: l.canCommunicate,
    };
  });

  const userList = users.map((u) => {
    const p = gPro(u.profile);
    return {
      id: u.id,
      name: [p.firstName, p.lastName].filter(Boolean).join(" ") || u.email,
      email: u.email,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Guardian links</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Link guardian accounts to students so they can view progress in the Family portal.
        </p>
      </div>
      <GuardiansClient initialLinks={linkList} users={userList} />
    </div>
  );
}
