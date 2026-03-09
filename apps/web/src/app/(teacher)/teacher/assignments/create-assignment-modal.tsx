"use client";

import { useState } from "react";
import { Button } from "@eduverse/ui";

const TYPES = [
  { value: "PROJECT", label: "Project" },
  { value: "CODING_CHALLENGE", label: "Coding Challenge" },
  { value: "QUIZ", label: "Quiz" },
  { value: "PEER_REVIEW", label: "Peer Review" },
] as const;

type Props = {
  scheduleId: string;
  onClose: () => void;
  onCreated: () => void;
};

export function CreateAssignmentModal({ scheduleId, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<string>("PROJECT");
  const [dueDate, setDueDate] = useState("");
  const [maxPoints, setMaxPoints] = useState(100);
  const [allowLateSubmit, setAllowLateSubmit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduleId,
          title: title.trim(),
          description: description.trim() || null,
          type,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          maxPoints,
          allowLateSubmit,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to create");
        return;
      }
      alert("Success! Assignment created.");
      onClose();
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Create assignment</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-foreground">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. Week 3 Project"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">Due date</label>
            <input
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground">Max points</label>
              <input
                type="number"
                min={0}
                value={maxPoints}
                onChange={(e) => setMaxPoints(Number(e.target.value) || 0)}
                className="mt-1 w-24 rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <input
                type="checkbox"
                id="allowLate"
                checked={allowLateSubmit}
                onChange={(e) => setAllowLateSubmit(e.target.checked)}
                className="rounded border-input"
              />
              <label htmlFor="allowLate" className="text-sm text-foreground">
                Allow late submit
              </label>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
