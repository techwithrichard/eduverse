import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { ReportsClient } from "./reports-client";

export default async function AdminReportsPage() {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View and export institution reports. Choose a report type, view as summary or table, and download as CSV, JSON, or print to PDF.
        </p>
      </div>
      <ReportsClient />
    </div>
  );
}
