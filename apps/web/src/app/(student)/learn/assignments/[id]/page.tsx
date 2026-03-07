import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AssignmentDetailClient } from "./assignment-detail-client";

type Props = { params: Promise<{ id: string }> };

export default async function AssignmentDetailPage({ params }: Props) {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;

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
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <AssignmentDetailClient assignmentId={id} />
      </main>
    </div>
  );
}
