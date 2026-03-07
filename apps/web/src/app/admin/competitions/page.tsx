import { CompetitionsClient } from "./competitions-client";

export default function AdminCompetitionsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Competitions</h1>
      <p className="text-muted-foreground">
        Create competitions, manage registration and status, and judge entries.
      </p>
      <CompetitionsClient />
    </div>
  );
}
