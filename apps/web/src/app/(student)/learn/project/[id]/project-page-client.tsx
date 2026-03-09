"use client";

import { CodeWorkspaceClient } from "./code-workspace-client";
import { DocumentProjectView } from "./document-project-view";

type LearnerLevel = "blocks" | "blocks-and-code" | "text" | "full-ide";

type Props = {
  projectId: string;
  projectType: string;
  isCoding: boolean;
  title: string;
  description: string | null;
  dueDate: string | null;
  content: unknown;
  learnerLevel: LearnerLevel;
};

export function ProjectPageClient({
  projectId,
  projectType,
  isCoding,
  title,
  description,
  dueDate,
  content,
  learnerLevel,
}: Props) {
  if (isCoding) {
    return (
      <CodeWorkspaceClient
        projectId={projectId}
        learnerLevel={learnerLevel}
      />
    );
  }
  return (
    <DocumentProjectView
      projectId={projectId}
      title={title}
      description={description}
      type={projectType}
      dueDate={dueDate}
      initialContent={content}
    />
  );
}
