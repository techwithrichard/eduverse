"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";

type Competition = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  scope: string;
  status: string;
  startDate: string;
  endDate: string;
  entryCount: number;
};

export function CompetitionsListClient() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (scope) params.set("scope", scope);
    if (status) params.set("status", status);
    fetch(`/api/competitions?${params}`)
      .then((res) => (res.ok ? res.json() : []))
      .then(setCompetitions)
      .finally(() => setLoading(false));
  }, [scope, status]);

  if (loading) {
    return (
      <div className="mt-6 flex items-center gap-2 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading…
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="JUDGING">Judging</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="rounded border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">All scopes</option>
          <option value="CLASS">Class</option>
          <option value="GRADE">Grade</option>
          <option value="SCHOOL">School</option>
          <option value="DISTRICT">District</option>
          <option value="GLOBAL">Global</option>
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {competitions.length === 0 ? (
          <p className="col-span-full rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center text-muted-foreground">
            No competitions match. Try changing filters.
          </p>
        ) : (
          competitions.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                href={`/competitions/${c.id}`}
                className="block rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md"
              >
                <h3 className="font-medium text-foreground">{c.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.type.replace("_", " ")} · {c.scope}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {new Date(c.startDate).toLocaleDateString()} – {new Date(c.endDate).toLocaleDateString()} · {c.entryCount} entries
                </p>
                <span className={`mt-2 inline-block rounded px-2 py-0.5 text-xs font-medium ${
                  c.status === "OPEN" || c.status === "IN_PROGRESS"
                    ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                    : c.status === "CLOSED"
                      ? "bg-muted text-muted-foreground"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                }`}>
                  {c.status.replace("_", " ")}
                </span>
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
