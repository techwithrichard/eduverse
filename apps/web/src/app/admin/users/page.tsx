import { prisma } from "@eduverse/database";
import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { UserTable } from "./user-table";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      where: { institutionId, status: { not: "ARCHIVED" } },
      include: {
        userRoles: { include: { role: true } },
      },
      orderBy: { email: "asc" },
      take: 100,
    }),
    prisma.role.findMany({
      where: { institutionId },
      orderBy: { hierarchyLevel: "asc" },
    }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-foreground">Users</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Manage users and role assignments.
      </p>
      <UserTable users={users} roles={roles} />
    </div>
  );
}
