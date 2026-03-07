import { FamilyDashboardClient } from "./family-dashboard-client";

export default function FamilyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">My students</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View progress and portfolios for students linked to your account.
        </p>
      </div>
      <FamilyDashboardClient />
    </div>
  );
}
