"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { CreateProjectModal } from "./create-project-modal";

type ProjectItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  dueDate: string | null;
  status?: string;
  updatedAt: string;
};

type ClassAssignmentItem = {
  id: string;
  title: string;
  type: string;
  dueDate: string | null;
  schedule: { subject: { code: string; name: string }; section: { name: string } };
  submission: { status: string } | null;
};

const TYPE_LABELS: Record<string, string> = {
  JAVASCRIPT: "JavaScript",
  PYTHON: "Python",
  SCRATCH: "Scratch",
  BLOCKLY: "Blockly",
  DOCUMENT: "Document",
  PRESENTATION: "Presentation",
  SPREADSHEET: "Spreadsheet",
  DESIGN: "Design",
  PROJECT: "Project",
};

export function LearnPageClient() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [classAssignments, setClassAssignments] = useState<ClassAssignmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  async function fetchProjects() {
    try {
      const res = await fetch("/api/learn/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
      }
    } finally {
      setLoading(false);
    }
  }

  async function fetchClassAssignments() {
    const res = await fetch("/api/assignments?my=true");
    if (res.ok) {
      const data = await res.json();
      setClassAssignments(data);
    }
  }

  useEffect(() => {
    let done = false;
    Promise.all([
      fetch("/api/learn/projects").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/assignments?my=true").then((r) => (r.ok ? r.json() : [])),
    ]).then(([projectData, assignmentData]) => {
      if (!done) {
        setProjects(projectData);
        setClassAssignments(assignmentData);
      }
    }).finally(() => {
      if (!done) setLoading(false);
    });
    return () => { done = true; };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-xl border border-border bg-muted/50"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* From your classes — teacher-created assignments */}
      {classAssignments.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">From your classes</h2>
            <Link
              href="/learn/assignments"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classAssignments.slice(0, 6).map((a) => (
              <Link
                key={a.id}
                href="/learn/assignments"
                className="group rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md"
              >
                <h3 className="font-medium text-foreground group-hover:text-primary">
                  {a.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {a.schedule?.subject?.name ?? a.schedule?.subject?.code ?? "Class"} · {a.schedule?.section?.name ?? ""}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {TYPE_LABELS[a.type] ?? a.type}
                  {a.dueDate && ` · Due ${new Date(a.dueDate).toLocaleDateString()}`}
                </p>
                {a.submission && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {a.submission.status === "SUBMITTED" ? "Submitted" : "Not submitted"}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* My projects — student's own projects */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">My projects</h2>
          <Button onClick={() => setCreateModalOpen(true)}>
            + New project
          </Button>
        </div>
        {createModalOpen && (
          <CreateProjectModal
            onClose={() => setCreateModalOpen(false)}
            onCreated={fetchProjects}
          />
        )}
        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center">
            <p className="text-muted-foreground">No projects yet.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Create a project to get started — choose coding, document, presentation, design, or spreadsheet. Due date is optional.
            </p>
            <Button className="mt-4" onClick={() => setCreateModalOpen(true)}>
              Create your first project
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/learn/project/${p.id}`}
                className="group rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md"
              >
                <h3 className="font-medium text-foreground group-hover:text-primary">
                  {p.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {TYPE_LABELS[p.type] ?? p.type} · {p.visibility}
                </p>
                {p.dueDate && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Due {new Date(p.dueDate).toLocaleDateString()}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Updated {new Date(p.updatedAt).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
