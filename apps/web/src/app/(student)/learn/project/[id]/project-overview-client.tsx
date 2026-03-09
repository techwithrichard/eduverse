"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

const TYPE_LABELS: Record<string, string> = {
  JAVASCRIPT: "JavaScript",
  PYTHON: "Python",
  SCRATCH: "Scratch",
  BLOCKLY: "Blockly",
  DOCUMENT: "Document",
  PRESENTATION: "Presentation",
  SPREADSHEET: "Spreadsheet",
  DESIGN: "Design",
  JAVA: "Java",
  CPP: "C++",
  ROBOTICS: "Robotics",
};

type Props = {
  projectId: string;
  projectType: string;
  isCoding: boolean;
  title: string;
  description: string | null;
  dueDate: string | null;
  submittedAt: string | null;
  submissionAttachmentUrl: string | null;
  submissionAttachmentName: string | null;
  submissionScore: number | null;
  submissionFeedback: string | null;
  submissionSummary: string | null;
};

export function ProjectOverviewClient({
  projectId,
  projectType,
  isCoding,
  title,
  description,
  dueDate,
  submittedAt,
  submissionAttachmentUrl,
  submissionAttachmentName,
  submissionScore,
  submissionFeedback,
  submissionSummary,
}: Props) {
  const workHref = isCoding ? `/learn/project/${projectId}/code` : `/learn/project/${projectId}/doc`;
  const workLabel = isCoding ? "Open in code editor" : "Open to work on document";

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [summary, setSummary] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(submissionAttachmentUrl);
  const [attachmentName, setAttachmentName] = useState<string | null>(submissionAttachmentName);
  const [attachmentMime, setAttachmentMime] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError("");
    try {
      const formData = new FormData();
      formData.set("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || "Upload failed");
        return;
      }
      const data = await res.json();
      setAttachmentUrl(data.url);
      setAttachmentName(data.name ?? file.name);
      setAttachmentMime(data.mime ?? file.type);
    } catch {
      setSubmitError("Upload failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/learn/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submittedAt: new Date().toISOString(),
          submissionAttachmentUrl: attachmentUrl ?? undefined,
          submissionAttachmentName: attachmentName ?? undefined,
          submissionAttachmentMime: attachmentMime ?? undefined,
          submissionSummary: summary.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || "Submit failed");
        return;
      }
      alert("Success! Your project has been submitted.");
      window.location.reload();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {TYPE_LABELS[projectType] ?? projectType}
            </p>
            {dueDate && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                Due {new Date(dueDate).toLocaleDateString()}
              </p>
            )}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/learn">← Back to projects</Link>
          </Button>
        </div>
        {description && (
          <p className="mt-4 text-muted-foreground">{description}</p>
        )}
        <div className="mt-6">
          <Button asChild>
            <Link href={workHref}>{workLabel}</Link>
          </Button>
        </div>
      </div>

      {!submittedAt && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground">Submit this project</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a file (PDF, Word, Excel, etc.) and/or add a brief description of what you did. Teachers and parents can view this when marking.
          </p>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">What you did (optional)</label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief description of your work..."
                rows={2}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Attach file (optional)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv"
                onChange={handleFileChange}
                className="block w-full text-sm text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:text-primary-foreground file:hover:bg-primary/90"
              />
              {attachmentName && (
                <p className="mt-1 text-xs text-muted-foreground">Selected: {attachmentName}</p>
              )}
            </div>
            {submitError && <p className="text-sm text-destructive">{submitError}</p>}
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit project"}
            </Button>
          </form>
        </div>
      )}

      {(submittedAt || submissionScore != null || submissionFeedback || submissionSummary) && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground">Submission & score</h2>
          {submittedAt && (
            <p className="mt-1 text-sm text-muted-foreground">
              Submitted {new Date(submittedAt).toLocaleString()}
            </p>
          )}
          {submissionAttachmentUrl && (
            <p className="mt-2">
              <a
                href={submissionAttachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary underline"
              >
                {submissionAttachmentName || "View submitted file"}
              </a>
            </p>
          )}
          {submissionSummary && (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">What you did: </span>
              {submissionSummary}
            </p>
          )}
          {submissionScore != null && (
            <p className="mt-2 text-sm font-medium text-foreground">
              Score: {submissionScore} / 100
            </p>
          )}
          {submissionFeedback && (
            <div className="mt-2 rounded-md bg-muted/50 p-3 text-sm text-foreground">
              <span className="font-medium">Feedback: </span>
              {submissionFeedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
