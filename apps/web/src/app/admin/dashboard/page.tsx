import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { DashboardClient } from "./dashboard-client";

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  const [studentCount, teacherCount, sectionCount, pendingCount] = await Promise.all([
    prisma.user.count({
      where: { institutionId, userRoles: { some: { role: { name: "Student" } } }, status: "ACTIVE" },
    }),
    prisma.user.count({
      where: { institutionId, userRoles: { some: { role: { name: "Teacher" } } }, status: "ACTIVE" },
    }),
    prisma.section.count({ where: { branch: { institutionId } } }),
    prisma.user.count({ where: { institutionId, status: "PENDING" } }),
  ]);

  const stats = { studentCount, teacherCount, classCount: sectionCount, pendingCount };
  const activityItems = await prisma.auditLog
    .findMany({ orderBy: { createdAt: "desc" }, take: 20 })
    .then((logs) =>
      logs.map((l) => ({ id: l.id, action: l.action, resource: l.resource, createdAt: l.createdAt.toISOString() }))
    );

  return (
    <DashboardClient
      stats={stats}
      activityItems={activityItems}
    />
  );
}
