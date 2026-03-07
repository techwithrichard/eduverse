"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

type ProjectItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  updatedAt: string;
};

export function LearnPageClient() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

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

  useEffect(() => {
    fetchProjects();
  }, []);

  async function handleNewProject() {
    setCreating(true);
    try {
      const res = await fetch("/api/learn/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Project", type: "JAVASCRIPT" }),
      });
      if (res.ok) {
        const data = await res.json();
        window.location.href = `/learn/project/${data.id}`;
      } else {
        alert("Could not create project.");
      }
    } finally {
      setCreating(false);
    }
  }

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
    <div className="space-y-6">
      <Button onClick={handleNewProject} disabled={creating}>
        {creating ? "Creating…" : "+ New project"}
      </Button>
      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center">
          <p className="text-muted-foreground">No projects yet.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Click &quot;New project&quot; to start coding with blocks or JavaScript.
          </p>
          <Button className="mt-4" onClick={handleNewProject} disabled={creating}>
            {creating ? "Creating…" : "Create your first project"}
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
                {p.type} · {p.visibility}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Updated {new Date(p.updatedAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
