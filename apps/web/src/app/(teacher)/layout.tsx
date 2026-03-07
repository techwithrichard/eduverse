import { RequireTeacherOrAdmin } from "@/components/auth/require-permission";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";
import Link from "next/link";

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  const name =
    [session?.user?.profile?.firstName, session?.user?.profile?.lastName].filter(Boolean).join(" ") ||
    session?.user?.email ||
    "Teacher";

  return (
    <RequireTeacherOrAdmin>
      <div className="flex min-h-screen flex-col bg-background">
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-2">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold text-foreground hover:underline">
              Eduverse
            </Link>
            <Link
              href="/teacher/assignments"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Assignments
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
            <Link href="/settings" className="text-sm text-muted-foreground hover:text-foreground">
              Settings
            </Link>
            <span className="text-sm text-muted-foreground">{name}</span>
          </div>
        </header>
        <main className="flex-1 p-4">{children}</main>
      </div>
    </RequireTeacherOrAdmin>
  );
}
