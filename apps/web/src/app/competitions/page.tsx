import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CompetitionsListClient } from "./competitions-list-client";

export default async function CompetitionsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <header className="border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold text-lg text-primary">
              Eduverse Code
            </Link>
            <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
              Projects
            </Link>
            <Link href="/learn/assignments" className="text-sm text-muted-foreground hover:text-foreground">
              Assignments
            </Link>
            <Link href="/competitions" className="text-sm font-medium text-foreground">
              Competitions
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-foreground">Competitions</h1>
        <p className="mt-1 text-muted-foreground">
          Join coding competitions. Register when open, submit your project, and see the leaderboard.
        </p>
        <CompetitionsListClient />
      </main>
    </div>
  );
}
