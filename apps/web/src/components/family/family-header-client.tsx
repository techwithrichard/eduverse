"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export function FamilyHeaderClient({ name }: { name: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link
            href="/family"
            className="flex items-center gap-2 font-semibold text-foreground hover:text-primary"
          >
            <span className="text-xl" aria-hidden>🏠</span>
            <span>Family</span>
          </Link>
          <Link href="/family" className="text-sm text-muted-foreground hover:text-foreground">
            My students
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-sm text-muted-foreground">{name}</span>
        </div>
      </div>
    </header>
  );
}
