import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";
import Link from "next/link";

export default async function FamilyLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  const name =
    [session.user.profile?.firstName, session.user.profile?.lastName].filter(Boolean).join(" ") ||
    session.user.email ||
    "Family";

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/80 to-background dark:from-amber-950/20 dark:to-background">
      <header className="sticky top-0 z-10 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link
              href="/family"
              className="flex items-center gap-2 font-semibold text-foreground hover:text-primary"
            >
              <span className="text-xl" aria-hidden>
                🏠
              </span>
              <span>Family</span>
            </Link>
            <Link
              href="/family"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              My students
            </Link>
          </div>
          <span className="text-sm text-muted-foreground">{name}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
