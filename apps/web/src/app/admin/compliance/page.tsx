import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { ComplianceClient } from "./compliance-client";

export default async function AdminCompliancePage() {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Compliance & Auditing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Query audit logs, export for retention, and review data export options.
        </p>
      </div>
      <ComplianceClient />
    </div>
  );
}
