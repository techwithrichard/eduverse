import { prisma } from "@eduverse/database";
import { PermissionMatrix } from "@/components/rbac/permission-matrix";
import { RolesPageClient } from "./roles-client";

export default async function RoleManagementPage() {
  const session = await import("@/lib/auth/server").then((m) => m.getSession());
  if (!session?.user?.institutionId) return null;
  const institutionId = session.user.institutionId;

  const roles = await prisma.role.findMany({
    where: { institutionId },
    orderBy: { hierarchyLevel: "asc" },
  });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-foreground">Role Management</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        View and edit permissions per role. Changes are saved when you click Update.
      </p>
      <RolesPageClient roles={roles} />
    </div>
  );
}
