import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { getDefaultDashboardPath } from "@/lib/dashboard-nav";

/**
 * Single dashboard entry: redirects authenticated users to the correct area by role.
 * After login, users land here and are sent to Admin dashboard, Teacher assignments, Learn, or Family.
 */
export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login?callbackUrl=/dashboard");
  }
  const roleNames = (session.user.roleNames as string[]) ?? [];
  const path = getDefaultDashboardPath(roleNames);
  redirect(path);
}
