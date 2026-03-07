"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { motion } from "framer-motion";
import { Leaderboard } from "@/components/competition/leaderboard";
import { JudgingTable } from "@/components/competition/judging-table";

type CompetitionState = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  scope: string;
  status: string;
  startDate: string;
  endDate: string;
  rules: unknown;
  maxParticipants: number | null;
  entryCount: number;
};

const STATUS_FLOW = ["DRAFT", "OPEN", "IN_PROGRESS", "JUDGING", "CLOSED"];

export function CompetitionDetailClient({
  competitionId,
  initialCompetition,
}: {
  competitionId: string;
  initialCompetition: CompetitionState;
}) {
  const [competition, setCompetition] = useState<CompetitionState>(initialCompetition);
  const [leaderboard, setLeaderboard] = useState<{ entries: unknown[] } | null>(null);
  const [tab, setTab] = useState<"overview" | "leaderboard" | "judge">("overview");
  const [updating, setUpdating] = useState(false);

  const fetchCompetition = useCallback(async () => {
    const res = await fetch(`/api/competitions/${competitionId}`);
    if (res.ok) {
      const data = await res.json();
      setCompetition((prev) => ({
        ...prev,
        ...data,
        startDate: data.startDate,
        endDate: data.endDate,
        entryCount: data.entryCount ?? prev.entryCount,
      }));
    }
  }, [competitionId]);

  const fetchLeaderboard = useCallback(async () => {
    const res = await fetch(`/api/competitions/${competitionId}/leaderboard`);
    if (res.ok) {
      const data = await res.json();
      setLeaderboard({ entries: data.entries ?? [] });
    }
  }, [competitionId]);

  useEffect(() => {
    fetchCompetition();
  }, [fetchCompetition]);

  useEffect(() => {
    if (tab === "leaderboard" || tab === "judge") fetchLeaderboard();
  }, [tab, fetchLeaderboard]);

  const updateStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/competitions/${competitionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setCompetition((prev) => ({ ...prev, status: newStatus }));
        if (tab === "leaderboard") fetchLeaderboard();
      }
    } finally {
      setUpdating(false);
    }
  };

  const nextStatus = STATUS_FLOW[STATUS_FLOW.indexOf(competition.status) + 1];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/competitions"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Competitions
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border border-border bg-card p-4"
      >
        <h1 className="text-2xl font-bold text-foreground">{competition.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {competition.type.replace("_", " ")} · {competition.scope} · {competition.entryCount} entries
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${
            competition.status === "OPEN" || competition.status === "IN_PROGRESS"
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : competition.status === "CLOSED"
                ? "bg-muted text-muted-foreground"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
          }`}>
            {competition.status.replace("_", " ")}
          </span>
          {nextStatus && (
            <Button
              size="sm"
              variant="outline"
              disabled={updating}
              onClick={() => updateStatus(nextStatus)}
            >
              Move to {nextStatus.replace("_", " ")}
            </Button>
          )}
        </div>
      </motion.div>

      <div className="flex gap-2 border-b border-border">
        {(["overview", "leaderboard", "judge"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize ${
              tab === t
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-border bg-card p-4"
        >
          <h2 className="font-semibold text-foreground">Details</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {competition.description || "No description."}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {new Date(competition.startDate).toLocaleString()} – {new Date(competition.endDate).toLocaleString()}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Student-facing page:{" "}
            <Link
              href={`/competitions/${competitionId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              /competitions/{competitionId}
            </Link>
          </p>
        </motion.div>
      )}

      {tab === "leaderboard" && (
        <Leaderboard
          competitionId={competitionId}
          entries={leaderboard?.entries ?? []}
          refreshIntervalMs={10000}
          title={competition.title}
        />
      )}

      {tab === "judge" && (
        <JudgingTable
          competitionId={competitionId}
          entries={leaderboard?.entries ?? []}
          onJudged={fetchLeaderboard}
        />
      )}
    </div>
  );
}
