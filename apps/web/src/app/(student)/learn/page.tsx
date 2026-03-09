import { LearnPageClient } from "./learn-page-client";

export default async function LearnPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">My Projects</h1>
        <p className="mt-1 text-muted-foreground">
          Create and open coding projects. Start with blocks or jump straight to code.
        </p>
      </div>
      <LearnPageClient />
    </div>
  );
}
