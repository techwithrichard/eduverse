"use client";

import { useState, useEffect, useRef } from "react";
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
  const [learnerSummary, setLearnerSummary] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentMime, setAttachmentMime] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/learn/projects")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setProjects(data);
        if (data.length) setSelectedProjectId(data[0].id);
      });
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Upload failed");
        return;
      }
      const data = await res.json();
      setAttachmentUrl(data.url);
      setAttachmentName(data.name ?? file.name);
      setAttachmentMime(data.mime ?? "");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const clearAttachment = () => {
    setAttachmentUrl("");
    setAttachmentName("");
    setAttachmentMime("");
  };

  const handleSubmit = async () => {
    const hasProject = !!selectedProjectId;
    const hasAttachment = !!attachmentUrl;
    if (!hasProject && !hasAttachment) {
      setError("Submit a project and/or a file (PDF, Word, Excel, etc.).");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const body: {
        projectId?: string;
        learnerSummary?: string;
        attachmentUrl?: string;
        attachmentName?: string;
        attachmentMime?: string;
      } = {};
      if (selectedProjectId) body.projectId = selectedProjectId;
      if (learnerSummary.trim()) body.learnerSummary = learnerSummary.trim();
      if (attachmentUrl) {
        body.attachmentUrl = attachmentUrl;
        if (attachmentName) body.attachmentName = attachmentName;
        if (attachmentMime) body.attachmentMime = attachmentMime;
      }
      const res = await fetch(`/api/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Submit failed");
        return;
      }
      alert("Success! Your submission has been received.");
      onSubmitted();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = !!selectedProjectId || !!attachmentUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Submit: {title}</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Link a project and/or attach a file (PDF, Word, Excel, etc.) and add a brief overview of what you did.
        </p>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground">Project (optional)</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">None — submit file only</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            {projects.length === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                <a href="/learn" className="text-primary hover:underline">
                  Go to My Projects
                </a>{" "}
                to create one.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground">File attachment (optional)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.txt,.csv"
              onChange={handleFileChange}
              className="mt-1 w-full text-sm text-muted-foreground file:mr-2 file:rounded file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:text-primary-foreground"
            />
            {attachmentUrl && (
              <div className="mt-2 flex items-center gap-2 rounded border border-border bg-muted/30 px-3 py-2 text-sm">
                <span className="truncate text-foreground">{attachmentName || "File"}</span>
                <Button type="button" variant="ghost" size="sm" onClick={clearAttachment}>
                  Remove
                </Button>
              </div>
            )}
            {uploading && <p className="mt-1 text-xs text-muted-foreground">Uploading…</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground">Brief overview of what you did</label>
            <textarea
              value={learnerSummary}
              onChange={(e) => setLearnerSummary(e.target.value)}
              placeholder="E.g. I built a slideshow with 5 slides and added notes for each."
              rows={3}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || !canSubmit}>
            {submitting ? "Submitting…" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
