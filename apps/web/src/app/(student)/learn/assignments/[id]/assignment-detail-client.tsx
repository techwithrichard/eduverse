"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { SubmitAssignmentModal } from "../submit-assignment-modal";

type Assignment = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  dueDate: string | null;
  maxPoints: number;
  allowLateSubmit: boolean;
  schedule: { subject: { code: string }; section: { name: string } };
  submission: {
    id: string;
    status: string;
    submittedAt: string | null;
    autoScore: number | null;
    teacherScore: number | null;
    feedback: string | null;
    learnerSummary: string | null;
    attachmentUrl: string | null;
    attachmentName: string | null;
    regradeRequestedAt: string | null;
  } | null;
};

export function AssignmentDetailClient({ assignmentId }: { assignmentId: string }) {
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [requestingRegrade, setRequestingRegrade] = useState(false);

  useEffect(() => {
    fetch(`/api/assignments/${assignmentId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then(setAssignment)
      .catch(() => setAssignment(null))
      .finally(() => setLoading(false));
  }, [assignmentId]);

  const handleSubmitted = () => {
    setSubmitModalOpen(false);
    fetch(`/api/assignments/${assignmentId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(setAssignment);
  };

  const handleRequestRegrade = async () => {
    if (!sub?.id) return;
    setRequestingRegrade(true);
    try {
      const res = await fetch(`/api/submissions/${sub.id}/request-regrade`, { method: "POST" });
      if (res.ok) {
        fetch(`/api/assignments/${assignmentId}`)
          .then((res) => (res.ok ? res.json() : null))
          .then(setAssignment);
      }
    } finally {
      setRequestingRegrade(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading…
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <p className="text-muted-foreground">Assignment not found or you don’t have access.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/learn/assignments">Back to Assignments</Link>
        </Button>
      </div>
    );
  }

  const sub = assignment.submission;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{assignment.title}</h1>
          <p className="mt-1 text-muted-foreground">
            {assignment.schedule.section.name} · {assignment.schedule.subject.code} · {assignment.type.replace("_", " ")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Due {assignment.dueDate ? new Date(assignment.dueDate).toLocaleString() : "No due date"} · {assignment.maxPoints} pts
            {assignment.allowLateSubmit && " · Late submission allowed"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/learn">Open project</Link>
          </Button>
          <Button onClick={() => setSubmitModalOpen(true)}>
            {sub ? "Resubmit" : "Submit"}
          </Button>
        </div>
      </div>

      {assignment.description && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-medium text-foreground">Description</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
            {assignment.description}
          </p>
        </div>
      )}

      {sub && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-medium text-foreground">Your submission</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Status: <span className="font-medium text-foreground">{sub.status}</span>
            {sub.submittedAt && ` · Submitted ${new Date(sub.submittedAt).toLocaleString()}`}
          </p>
          {(sub.autoScore != null || sub.teacherScore != null) && (
            <p className="mt-1 text-sm">
              Score:{" "}
              <span className="font-medium text-foreground">
                {sub.teacherScore != null ? sub.teacherScore : sub.autoScore ?? "—"} / {assignment.maxPoints}
              </span>
              {sub.autoScore != null && sub.teacherScore == null && (
                <span className="ml-1 text-xs text-muted-foreground">(auto)</span>
              )}
            </p>
          )}
          {sub.feedback && (
            <p className="mt-2 text-sm text-muted-foreground">{sub.feedback}</p>
          )}
          {sub.learnerSummary && (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Your overview: </span>
              {sub.learnerSummary}
            </p>
          )}
          {sub.attachmentUrl && (
            <p className="mt-2 text-sm">
              <a
                href={sub.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {sub.attachmentName || "View attached file"}
              </a>
            </p>
          )}
          {(sub.status === "GRADED" || sub.status === "RETURNED") && (
            <div className="mt-3">
              {sub.regradeRequestedAt ? (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  Regrade requested. Your teacher will review.
                </p>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRequestRegrade}
                  disabled={requestingRegrade}
                >
                  {requestingRegrade ? "Requesting…" : "Request regrade"}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {submitModalOpen && (
        <SubmitAssignmentModal
          assignmentId={assignmentId}
          title={assignment.title}
          onClose={() => setSubmitModalOpen(false)}
          onSubmitted={handleSubmitted}
        />
      )}
    </div>
  );
}
