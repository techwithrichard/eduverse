import { CompetitionsListClient } from "./competitions-list-client";

export default async function CompetitionsPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-foreground">Competitions</h1>
      <p className="mt-1 text-muted-foreground">
        Join coding competitions. Register when open, submit your project, and see the leaderboard.
      </p>
      <CompetitionsListClient />
    </div>
  );
}
