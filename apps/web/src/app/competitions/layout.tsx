import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function CompetitionsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  const name =
    [session.user.profile?.firstName, session.user.profile?.lastName].filter(Boolean).join(" ") ||
    session.user.email ||
    "User";
  const roleNames = (session.user.roleNames as string[]) ?? [];

  return (
    <DashboardShell userDisplayName={name} roleNames={roleNames}>
      {children}
    </DashboardShell>
  );
}
