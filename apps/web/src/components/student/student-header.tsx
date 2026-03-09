"use client";

import Link from "next/link";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";

export function StudentHeader({ name }: { name: string }) {
  return (
    <header className="flex shrink-0 items-center justify-between border-b border-border bg-card px-4 py-2">
      <div className="flex items-center gap-4">
        <Link href="/dashboard" className="font-semibold text-foreground hover:underline">
          Dashboard
        </Link>
        <Link href="/learn/assignments" className="text-sm text-muted-foreground hover:text-foreground">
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
  );
}
