"use client";

import { useState, useEffect } from "react";
import { Button } from "@eduverse/ui";

type ProjectItem = { id: string; title: string };

type Props = {
  assignmentId: string;
  title: string;
  onClose: () => void;
  onSubmitted: () => void;
};

export function SubmitAssignmentModal({ assignmentId, title, onClose, onSubmitted }: Props) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/learn/projects")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setProjects(data);
        if (data.length) setSelectedProjectId(data[0].id);
      });
  }, []);

  const handleSubmit = async () => {
    if (!selectedProjectId) {
      setError("Select a project to submit");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProjectId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Submit failed");
        return;
      }
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Submit: {title}</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Choose a project to submit for this assignment.
        </p>
        <div className="space-y-3">
          <label className="block text-sm font-medium text-foreground">Project</label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
          >
            {projects.length === 0 ? (
              <option value="">No projects — create one first</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))
            )}
          </select>
          {projects.length === 0 && (
            <p className="text-xs text-muted-foreground">
              <a href="/learn" className="text-primary hover:underline">
                Go to My Projects
              </a>{" "}
              to create a project, then return here to submit.
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || projects.length === 0}>
            {submitting ? "Submitting…" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
