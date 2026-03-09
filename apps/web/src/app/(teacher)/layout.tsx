import { RequireTeacherOrAdmin } from "@/components/auth/require-permission";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const name =
    [session?.user?.profile?.firstName, session?.user?.profile?.lastName].filter(Boolean).join(" ") ||
    session?.user?.email ||
    "Teacher";
  const roleNames = (session?.user?.roleNames as string[]) ?? [];

  return (
    <RequireTeacherOrAdmin>
      <DashboardShell userDisplayName={name} roleNames={roleNames}>
        {children}
      </DashboardShell>
    </RequireTeacherOrAdmin>
  );
}
