"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@eduverse/ui";

type Submission = {
  id: string;
  studentId: string;
  projectId: string | null;
  status: string;
  submittedAt: string | null;
  autoScore: number | null;
  teacherScore: number | null;
  feedback: string | null;
  learnerSummary: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  regradeRequestedAt: string | null;
  student: { id: string; email: string; profile: unknown };
  project: { id: string; title: string } | null;
};

type Props = {
  assignmentId: string;
  onClose: () => void;
  onGraded: () => void;
};

export function SubmissionsQueue({ assignmentId, onClose, onGraded }: Props) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  const fetchSubmissions = useCallback(async () => {
    try {
      const res = await fetch(`/api/assignments/${assignmentId}/submissions`);
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const handleGrade = async (submissionId: string) => {
    const teacherScore = score.trim() ? parseInt(score, 10) : undefined;
    if (teacherScore !== undefined && (isNaN(teacherScore) || teacherScore < 0)) return;
    setGradingId(submissionId);
    try {
      const res = await fetch(`/api/submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teacherScore, feedback: feedback.trim() || undefined }),
      });
      if (res.ok) {
        setGradingId(null);
        setScore("");
        setFeedback("");
        fetchSubmissions();
      }
    } finally {
      setGradingId(null);
    }
  };

  const openGrade = (s: Submission) => {
    setGradingId(s.id);
    setScore(s.teacherScore != null ? String(s.teacherScore) : "");
    setFeedback(s.feedback ?? "");
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading submissions…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onClose}>
          ← Back to assignments
        </Button>
      </div>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-3 font-medium text-foreground">Student</th>
              <th className="p-3 font-medium text-foreground">Status</th>
              <th className="p-3 font-medium text-foreground">Submitted</th>
              <th className="p-3 font-medium text-foreground">Score</th>
              <th className="p-3 font-medium text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted-foreground">
                  No submissions yet.
                </td>
              </tr>
            ) : (
              submissions.map((s) => {
                const profile = s.student.profile as { firstName?: string; lastName?: string };
                const name = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || s.student.email;
                const isGrading = gradingId === s.id;
                return (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <div>
                        <span className="font-medium text-foreground">{name}</span>
                        {s.regradeRequestedAt && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            Regrade requested
                          </span>
                        )}
                        <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-xs">
                          {s.project && (
                            <a
                              href={`/learn/project/${s.project.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              View project
                            </a>
                          )}
                          {s.attachmentUrl && (
                            <a
                              href={s.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              {s.attachmentName || "Attachment"}
                            </a>
                          )}
                        </div>
                        {s.learnerSummary && (
                          <p className="mt-1 max-w-md text-xs text-muted-foreground line-clamp-2" title={s.learnerSummary}>
                            {s.learnerSummary}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-muted-foreground">{s.status}</td>
                    <td className="p-3 text-muted-foreground">
                      {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "—"}
                    </td>
                    <td className="p-3">
                      {s.teacherScore != null ? (
                        <span className="font-medium text-foreground">{s.teacherScore}</span>
                      ) : s.autoScore != null ? (
                        <span className="text-muted-foreground">Auto: {s.autoScore}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      {!isGrading ? (
                        <Button size="sm" variant="outline" onClick={() => openGrade(s)}>
                          {s.status === "GRADED" ? "Edit grade" : "Grade"}
                        </Button>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              value={score}
                              onChange={(e) => setScore(e.target.value)}
                              placeholder="Score"
                              className="w-20 rounded border border-input bg-background px-2 py-1 text-sm"
                            />
                            <Button
                              size="sm"
                              onClick={() => handleGrade(s.id)}
                            >
                              Save
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setGradingId(null)}>
                              Cancel
                            </Button>
                          </div>
                          <textarea
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            placeholder="Feedback (optional)"
                            className="w-full rounded border border-input bg-background px-2 py-1 text-sm"
                            rows={2}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
