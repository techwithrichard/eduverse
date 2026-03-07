import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { DashboardClient } from "./dashboard-client";

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  let stats = { studentCount: 0, teacherCount: 0, classCount: 0, pendingCount: 0 };
  let activityItems: { id: string; action: string; resource: string; createdAt: string }[] = [];

  try {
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
    stats = { studentCount, teacherCount, classCount: sectionCount, pendingCount };

    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    activityItems = logs.map((l) => ({
      id: l.id,
      action: l.action,
      resource: l.resource,
      createdAt: l.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error("Dashboard data error:", err);
    // Keep default stats and empty activity so the page still renders
  }

  return <DashboardClient stats={stats} activityItems={activityItems} />;
}
