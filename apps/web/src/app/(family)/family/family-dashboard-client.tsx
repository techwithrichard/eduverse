"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type Student = {
  id: string;
  name: string;
  email: string;
  sections: { name: string; grade: string }[];
  canViewGrades: boolean;
  canViewPortfolio: boolean;
  canCommunicate: boolean;
  relationship: string;
  isPrimary: boolean;
};

export function FamilyDashboardClient() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/family/students")
      .then((res) => (res.ok ? res.json() : { students: [] }))
      .then((data) => {
        setStudents(data.students ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-amber-300/60 bg-amber-50/50 dark:border-amber-700/50 dark:bg-amber-950/20 p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40 text-3xl">
          👨‍👩‍👧‍👦
        </div>
        <h2 className="text-lg font-medium text-foreground">No students linked yet</h2>
        <p className="mt-2 max-w-sm mx-auto text-sm text-muted-foreground">
          Students connected to your account will appear here. Ask your school to link your
          guardian account to your child&apos;s profile.
        </p>
        <p className="mt-4 text-xs text-muted-foreground">
          You can still sign in and use other parts of Eduverse.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {students.map((s) => (
        <Link
          key={s.id}
          href={`/family/students/${s.id}`}
          className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-semibold text-primary group-hover:bg-primary/25">
              {s.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-foreground truncate">{s.name}</h3>
              <p className="text-xs text-muted-foreground capitalize">{s.relationship}</p>
              {s.sections.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {s.sections.map((sec) => `${sec.grade || sec.name}`).filter(Boolean).join(", ") || s.sections.map((sec) => sec.name).join(", ")}
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {s.canViewGrades && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                Grades
              </span>
            )}
            {s.canViewPortfolio && (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                Portfolio
              </span>
            )}
            {s.canCommunicate && (
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-900/50 dark:text-violet-300">
                Contact
              </span>
            )}
          </div>
          <span className="mt-3 inline-flex items-center text-sm text-primary group-hover:underline">
            View progress →
          </span>
        </Link>
      ))}
    </div>
  );
}
