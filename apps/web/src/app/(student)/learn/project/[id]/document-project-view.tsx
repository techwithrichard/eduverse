"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

type Props = {
  projectId: string;
  title: string;
  description: string | null;
  type: string;
  dueDate: string | null;
  initialContent: unknown;
};

const TYPE_LABELS: Record<string, string> = {
  DOCUMENT: "Document",
  PRESENTATION: "Presentation",
  SPREADSHEET: "Spreadsheet",
  DESIGN: "Design",
};

export function DocumentProjectView({
  projectId,
  title,
  description,
  type,
  dueDate,
  initialContent,
}: Props) {
  const [documentBody, setDocumentBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const content = initialContent as { documentBody?: string } | null;
    setDocumentBody(content?.documentBody ?? "");
  }, [initialContent]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`/api/learn/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: { ...(initialContent as object), documentBody },
        }),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {TYPE_LABELS[type] ?? type}
            </p>
            {dueDate && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                Due {new Date(dueDate).toLocaleDateString()}
              </p>
            )}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/learn/project/${projectId}`}>Back to project</Link>
          </Button>
        </div>
        {description && (
          <p className="mt-4 text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-foreground">Your work</h2>
          {!editing ? (
            <Button onClick={() => setEditing(true)}>Open in editor</Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          )}
        </div>
        {editing ? (
          <textarea
            value={documentBody}
            onChange={(e) => setDocumentBody(e.target.value)}
            placeholder="Write your document, notes, or paste content here. You can submit this project or attach a file when submitting an assignment."
            className="mt-4 min-h-[320px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            spellCheck
          />
        ) : (
          <div className="mt-4 min-h-[200px] rounded-md border border-border bg-muted/30 p-4">
            {documentBody ? (
              <pre className="whitespace-pre-wrap font-sans text-sm text-foreground">
                {documentBody}
              </pre>
            ) : (
              <p className="text-muted-foreground">
                No content yet. Click &quot;Open in editor&quot; to add your work. You can also submit a file (PDF, Word, etc.) when turning in an assignment linked to this project.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
