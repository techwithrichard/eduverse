"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

type Entry = {
  id: string;
  studentId: string;
  displayName: string;
  rank: number;
  score: number | null;
  submittedAt: string | null;
  project?: { id: string; title: string };
};

export function Leaderboard({
  competitionId,
  entries,
  refreshIntervalMs = 10000,
  title,
}: {
  competitionId: string;
  entries: unknown[];
  refreshIntervalMs?: number;
  title: string;
}) {
  const [list, setList] = useState<Entry[]>(entries as Entry[]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setList(entries as Entry[]);
  }, [entries]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/competitions/${competitionId}/leaderboard`);
      if (res.ok) {
        const data = await res.json();
        setList(data.entries ?? []);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (refreshIntervalMs <= 0) return;
    const t = setInterval(refresh, refreshIntervalMs);
    return () => clearInterval(t);
  }, [competitionId, refreshIntervalMs]);

  const top3 = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Leaderboard</h2>
        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="text-sm text-primary hover:underline"
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {top3.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-3 gap-4"
        >
          {[1, 0, 2].map((idx) => {
            const e = top3[idx];
            if (!e) return null;
            const place = idx === 0 ? 2 : idx === 1 ? 1 : 3;
            return (
              <motion.div
                key={e.id}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: place * 0.1 }}
                className={`rounded-lg border border-border bg-card p-4 text-center ${
                  place === 1 ? "order-2 ring-2 ring-amber-400" : place === 2 ? "order-1" : "order-3"
                }`}
              >
                <div className="text-3xl font-bold text-muted-foreground">#{e.rank}</div>
                <div className="mt-2 font-medium text-foreground">{e.displayName}</div>
                <div className="mt-1 text-lg font-bold text-primary">{e.score ?? "—"}</div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-3 font-medium text-foreground">Rank</th>
              <th className="p-3 font-medium text-foreground">Name</th>
              <th className="p-3 font-medium text-foreground">Score</th>
              <th className="p-3 font-medium text-foreground">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {rest.map((e, i) => (
              <motion.tr
                key={e.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: (i + 3) * 0.03 }}
                className="border-b border-border last:border-0"
              >
                <td className="p-3 font-medium text-foreground">#{e.rank}</td>
                <td className="p-3 text-foreground">{e.displayName}</td>
                <td className="p-3 font-medium text-foreground">{e.score ?? "—"}</td>
                <td className="p-3 text-muted-foreground text-xs">
                  {e.submittedAt ? new Date(e.submittedAt).toLocaleString() : "—"}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && (
          <p className="p-6 text-center text-muted-foreground">No entries yet.</p>
        )}
      </div>
    </div>
  );
}
