"use client";

import { useState } from "react";
import { Button } from "@eduverse/ui";

const PROJECT_TYPES = [
  { value: "JAVASCRIPT", label: "Code (JavaScript)", category: "coding" },
  { value: "PYTHON", label: "Code (Python)", category: "coding" },
  { value: "SCRATCH", label: "Code (Scratch / Blocks)", category: "coding" },
  { value: "BLOCKLY", label: "Code (Blockly)", category: "coding" },
  { value: "DOCUMENT", label: "Document (Word / writing)", category: "doc" },
  { value: "PRESENTATION", label: "Presentation (PPT / slides)", category: "doc" },
  { value: "SPREADSHEET", label: "Spreadsheet (Excel / data)", category: "doc" },
  { value: "DESIGN", label: "Design (graphics / media)", category: "doc" },
] as const;

type Props = {
  onClose: () => void;
  onCreated?: () => void;
};

export function CreateProjectModal({ onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<string>("JAVASCRIPT");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const name = title.trim() || "Untitled Project";
    if (!name) {
      setError("Give your project a name.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/learn/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: name,
          type,
          description: description.trim() || undefined,
          dueDate: dueDate.trim() ? new Date(dueDate).toISOString() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create project. Try again.");
        return;
      }
      alert("Success! Project created.");
      onClose();
      onCreated?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
        <h2 className="text-xl font-semibold text-foreground">Create your project</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This is your project — add a name and type. Due date is optional. You can open and edit it anytime after creating.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="project-name" className="mb-1 block text-sm font-medium text-foreground">
              Project name
            </label>
            <input
              id="project-name"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My Essay, Science Presentation"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="project-type" className="mb-1 block text-sm font-medium text-foreground">
              Type
            </label>
            <select
              id="project-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-due" className="mb-1 block text-sm font-medium text-foreground">
              Due date <span className="text-muted-foreground">(optional)</span>
            </label>
            <input
              id="project-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="project-desc" className="mb-1 block text-sm font-medium text-foreground">
              Description <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description or instructions"
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create project"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
