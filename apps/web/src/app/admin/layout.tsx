import { RequireAdmin } from "@/components/auth/require-permission";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const name =
    [session?.user?.profile?.firstName, session?.user?.profile?.lastName].filter(Boolean).join(" ") ||
    session?.user?.email ||
    "Admin";

  return (
    <RequireAdmin>
      <AdminShell userDisplayName={name}>{children}</AdminShell>
    </RequireAdmin>
  );
}
