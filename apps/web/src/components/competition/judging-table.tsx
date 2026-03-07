"use client";

import { useState } from "react";
import { Button } from "@eduverse/ui";

type Entry = {
  id: string;
  studentId: string;
  displayName: string;
  rank: number;
  score: number | null;
  feedback: string | null;
  project?: { id: string; title: string };
};

export function JudgingTable({
  competitionId,
  entries,
  onJudged,
}: {
  competitionId: string;
  entries: unknown[];
  onJudged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  const list = entries as Entry[];

  const startEdit = (e: Entry) => {
    setEditingId(e.id);
    setScore(e.score != null ? String(e.score) : "");
    setFeedback(e.feedback ?? "");
  };

  const save = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/competition-entries/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: score.trim() ? parseInt(score, 10) : undefined,
          feedback: feedback.trim() || undefined,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        onJudged();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">Judge entries</h2>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-3 font-medium text-foreground">Rank</th>
              <th className="p-3 font-medium text-foreground">Participant</th>
              <th className="p-3 font-medium text-foreground">Score</th>
              <th className="p-3 font-medium text-foreground">Feedback</th>
              <th className="p-3 font-medium text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.id} className="border-b border-border last:border-0">
                <td className="p-3 font-medium text-foreground">#{e.rank}</td>
                <td className="p-3">
                  <span className="text-foreground">{e.displayName}</span>
                  {e.project && (
                    <a
                      href={`/learn/project/${e.project.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-xs text-primary hover:underline"
                    >
                      View project
                    </a>
                  )}
                </td>
                <td className="p-3">
                  {editingId === e.id ? (
                    <input
                      type="number"
                      value={score}
                      onChange={(ev) => setScore(ev.target.value)}
                      className="w-20 rounded border border-input bg-background px-2 py-1 text-sm"
                    />
                  ) : (
                    <span className="text-foreground">{e.score ?? "—"}</span>
                  )}
                </td>
                <td className="p-3">
                  {editingId === e.id ? (
                    <textarea
                      value={feedback}
                      onChange={(ev) => setFeedback(ev.target.value)}
                      className="w-full max-w-xs rounded border border-input bg-background px-2 py-1 text-sm"
                      rows={2}
                    />
                  ) : (
                    <span className="text-muted-foreground text-xs line-clamp-2">{e.feedback ?? "—"}</span>
                  )}
                </td>
                <td className="p-3">
                  {editingId === e.id ? (
                    <>
                      <Button size="sm" onClick={save} disabled={saving}>
                        Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => startEdit(e)}>
                      Grade
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && (
          <p className="p-6 text-center text-muted-foreground">No entries to judge.</p>
        )}
      </div>
    </div>
  );
}
