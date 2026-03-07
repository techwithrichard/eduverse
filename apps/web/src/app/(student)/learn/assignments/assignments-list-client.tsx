"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { SubmitAssignmentModal } from "./submit-assignment-modal";

type AssignmentItem = {
  id: string;
  scheduleId: string;
  title: string;
  description: string | null;
  type: string;
  dueDate: string | null;
  maxPoints: number;
  allowLateSubmit: boolean;
  schedule: {
    subject: { code: string; name: string };
    section: { name: string };
  };
  submission: {
    id: string;
    status: string;
    submittedAt: string | null;
    autoScore: number | null;
    teacherScore: number | null;
    feedback: string | null;
  } | null;
};

export function AssignmentsListClient() {
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitModal, setSubmitModal] = useState<{ assignmentId: string; title: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/assignments?my=true")
      .then((res) => res.ok ? res.json() : [])
      .then((data) => {
        if (!cancelled) setAssignments(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleSubmitted = () => {
    setSubmitModal(null);
    fetch("/api/assignments?my=true")
      .then((res) => res.ok ? res.json() : [])
      .then(setAssignments);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading…
      </div>
    );
  }

  if (assignments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center">
        <p className="text-muted-foreground">No assignments yet.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Assignments from your classes will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {assignments.map((a) => {
          const sub = a.submission;
          const status = sub?.status ?? "Not started";
          const isSubmitted = sub && (sub.status === "SUBMITTED" || sub.status === "LATE" || sub.status === "GRADED" || sub.status === "RETURNED");
          return (
            <div
              key={a.id}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <h3 className="font-medium text-foreground">{a.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {a.schedule.section.name} · {a.schedule.subject.code}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Due {a.dueDate ? new Date(a.dueDate).toLocaleString() : "No due date"} · {a.maxPoints} pts
              </p>
              <p className="mt-2 text-xs">
                <span
                  className={
                    status === "GRADED"
                      ? "text-green-600 dark:text-green-400"
                      : status === "SUBMITTED" || status === "LATE"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                  }
                >
                  {status}
                </span>
                {sub?.teacherScore != null && (
                  <span className="ml-2 font-medium text-foreground">
                    Score: {sub.teacherScore}/{a.maxPoints}
                  </span>
                )}
              </p>
              {sub?.feedback && (
                <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{sub.feedback}</p>
              )}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSubmitModal({ assignmentId: a.id, title: a.title })}
                >
                  {isSubmitted ? "Resubmit" : "Submit"}
                </Button>
                <Button size="sm" asChild>
                  <Link href={`/learn/assignments/${a.id}`}>View</Link>
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {submitModal && (
        <SubmitAssignmentModal
          assignmentId={submitModal.assignmentId}
          title={submitModal.title}
          onClose={() => setSubmitModal(null)}
          onSubmitted={handleSubmitted}
        />
      )}
    </div>
  );
}
