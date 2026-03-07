"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { motion, AnimatePresence } from "framer-motion";
import { Leaderboard } from "@/components/competition/leaderboard";

type Competition = {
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

type MyEntry = {
  id: string;
  projectId: string | null;
  submittedAt: string | null;
  score: number | null;
  rank: number | null;
  feedback: string | null;
  project: { id: string; title: string } | null;
} | null;

type RulesShape = { problemStatement?: string; testCases?: unknown[] };

export function CompetitionArenaClient({
  competitionId,
  competition,
  myEntry,
  userId,
}: {
  competitionId: string;
  competition: Competition;
  myEntry: MyEntry;
  userId: string;
}) {
  const [phase, setPhase] = useState<"registration" | "active" | "judging" | "results">("registration");
  const [projectId, setProjectId] = useState(myEntry?.projectId ?? "");
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState<unknown[]>([]);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");

  const rules = (competition.rules as RulesShape) ?? {};
  const problemStatement = rules.problemStatement ?? competition.description ?? "No problem description.";

  useEffect(() => {
    const status = competition.status;
    if (status === "OPEN" || status === "IN_PROGRESS") setPhase("active");
    else if (status === "JUDGING") setPhase("judging");
    else if (status === "CLOSED") setPhase("results");
    else setPhase("registration");
  }, [competition.status]);

  useEffect(() => {
    fetch("/api/learn/projects")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setProjects(data);
        if (!projectId && data.length) setProjectId(data[0].id);
      });
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    const res = await fetch(`/api/competitions/${competitionId}/leaderboard`);
    if (res.ok) {
      const data = await res.json();
      setLeaderboard(data.entries ?? []);
    }
  }, [competitionId]);

  useEffect(() => {
    if (phase === "results" || phase === "judging") fetchLeaderboard();
  }, [phase, fetchLeaderboard]);

  const now = new Date();
  const start = new Date(competition.startDate);
  const end = new Date(competition.endDate);
  const countdownMs = start > now ? start.getTime() - now.getTime() : end > now ? end.getTime() - now.getTime() : 0;
  const [countdown, setCountdown] = useState(countdownMs);

  useEffect(() => {
    if (countdownMs <= 0) return;
    const t = setInterval(() => {
      const now = new Date();
      const start = new Date(competition.startDate);
      const end = new Date(competition.endDate);
      const ms = start > now ? start.getTime() - now.getTime() : end > now ? end.getTime() - now.getTime() : 0;
      setCountdown(ms);
    }, 1000);
    return () => clearInterval(t);
  }, [competition.startDate, competition.endDate, countdownMs]);

  const registerAndSubmit = async () => {
    if (!projectId) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/competitions/${competitionId}/entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      if (res.ok) {
        setSubmitting(false);
        window.location.reload();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatCountdown = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m ${s % 60}s`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/learn" className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to Learn
        </Link>
        <span className="rounded px-2 py-0.5 text-xs font-medium bg-muted text-muted-foreground">
          {competition.status.replace("_", " ")}
        </span>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 rounded-xl border border-border bg-card p-6"
      >
        <h1 className="text-2xl font-bold text-foreground">{competition.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {competition.type.replace("_", " ")} · {competition.scope} · {competition.entryCount} participants
        </p>
        {countdown > 0 && (
          <p className="mt-3 text-lg font-medium text-primary">
            {start > now ? "Starts in: " : "Ends in: "}
            {formatCountdown(countdown)}
          </p>
        )}
      </motion.div>

      <AnimatePresence mode="wait">
        {phase === "registration" && (
          <motion.div
            key="registration"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-xl border border-border bg-card p-6"
          >
            <h2 className="font-semibold text-foreground">Registration</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Competition is not open yet or has ended. Check back when it opens.
            </p>
          </motion.div>
        )}

        {(phase === "active" || phase === "judging") && (
          <motion.div
            key="arena"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4">
                <h2 className="font-semibold text-foreground">Problem</h2>
                <div className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                  {problemStatement}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <h2 className="font-semibold text-foreground">Submit</h2>
                {myEntry?.submittedAt ? (
                  <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                    You submitted on {new Date(myEntry.submittedAt).toLocaleString()}.
                    {myEntry.project && (
                      <span className="block mt-1">
                        Project: <Link href={`/learn/project/${myEntry.project.id}`} className="underline">{myEntry.project.title}</Link>
                      </span>
                    )}
                  </p>
                ) : (
                  <>
                    <label className="mt-2 block text-sm text-muted-foreground">Choose project to submit</label>
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                    <Button
                      className="mt-3"
                      onClick={registerAndSubmit}
                      disabled={submitting || !projectId}
                    >
                      {submitting ? "Submitting…" : "Submit entry"}
                    </Button>
                  </>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold text-foreground">Code (optional)</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Paste code here to run tests locally, or submit a project above.
              </p>
              <div className="mt-2 flex gap-2">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="rounded border border-input bg-background px-2 py-1 text-sm"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                </select>
                <Button size="sm" variant="outline" onClick={() => alert("Test run (mock): OK")}>
                  Run tests
                </Button>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-2 w-full rounded border border-input bg-background p-3 font-mono text-sm min-h-[120px]"
                placeholder="// Your code here"
              />
            </div>
          </motion.div>
        )}

        {phase === "results" && (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h2 className="mb-4 text-lg font-semibold text-foreground">Results</h2>
            {myEntry?.score != null && (
              <p className="mb-4 text-muted-foreground">
                Your score: <strong className="text-foreground">{myEntry.score}</strong>
                {myEntry.rank != null && ` · Rank #${myEntry.rank}`}
                {myEntry.feedback && (
                  <span className="block mt-2 text-sm">{myEntry.feedback}</span>
                )}
              </p>
            )}
            <Leaderboard
              competitionId={competitionId}
              entries={leaderboard}
              refreshIntervalMs={0}
              title={competition.title}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
