import { getSession } from "@/lib/auth/server";
import Link from "next/link";
import { AssignmentsListClient } from "./assignments-list-client";

export default async function StudentAssignmentsPage() {
  const session = await getSession();
  const name =
    [session?.user?.profile?.firstName, session?.user?.profile?.lastName].filter(Boolean).join(" ") ||
    session?.user?.email ||
    "Learner";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 text-foreground">
      <header className="border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold text-lg text-primary">
              Eduverse Code
            </Link>
            <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
              Projects
            </Link>
            <Link href="/learn/assignments" className="text-sm font-medium text-foreground">
              Assignments
            </Link>
          </div>
          <span className="text-sm text-muted-foreground">Hi, {name}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
          <p className="mt-1 text-muted-foreground">
            View assignments from your classes. Open a project, complete the work, and submit.
          </p>
        </div>
        <AssignmentsListClient />
      </main>
    </div>
  );
}
