"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CodeWorkspace } from "@/components/ide/code-workspace";
import type { LearnerLevel } from "@/components/ide/code-workspace";
import type { ProjectContent } from "@/components/ide/code-workspace";

type ProjectData = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  content: ProjectContent;
  updatedAt: string;
};

type CodeWorkspaceClientProps = {
  projectId: string;
  learnerLevel: LearnerLevel;
};

export function CodeWorkspaceClient({
  projectId,
  learnerLevel,
}: CodeWorkspaceClientProps) {
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/learn/projects/${projectId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Project not found");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setProject(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const handleSave = useCallback(
    async (content: ProjectContent, visibility: string) => {
      const res = await fetch(`/api/learn/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, visibility }),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    [projectId]
  );

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading project…</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background">
        <p className="text-destructive">{error ?? "Project not found"}</p>
        <Link href="/learn" className="text-primary underline">
          Back to My Projects
        </Link>
      </div>
    );
  }

  const content = (project.content as ProjectContent) ?? {};
  const files = content?.files ?? { "main.js": "// Welcome!\nconsole.log('Hello!');\n" };

  return (
    <CodeWorkspace
      projectId={project.id}
      title={project.title}
      initialContent={{ ...content, files }}
      initialVisibility={project.visibility}
      learnerLevel={learnerLevel}
      onSave={handleSave}
      backHref={`/learn/project/${projectId}`}
    />
  );
}
