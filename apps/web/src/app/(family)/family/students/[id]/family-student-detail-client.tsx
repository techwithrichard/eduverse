"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type StudentSummary = {
  id: string;
  name: string;
  email: string;
  sections: { name: string; grade: string }[];
  canViewGrades: boolean;
  canViewPortfolio: boolean;
  canCommunicate: boolean;
  relationship: string;
  isPrimary: boolean;
};

type AssignmentRow = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  maxPoints: number;
  dueDate: string | null;
  subject: string;
  section: string;
  submission: {
    status: string;
    submittedAt: string | null;
    autoScore: number | null;
    teacherScore: number | null;
    feedback: string | null;
    learnerSummary: string | null;
    attachmentUrl: string | null;
    attachmentName: string | null;
  } | null;
};

type ProjectRow = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  visibility: string;
  thumbnail: string | null;
  status: string;
  dueDate: string | null;
  updatedAt: string;
  submittedAt: string | null;
  submissionAttachmentUrl: string | null;
  submissionAttachmentName: string | null;
  submissionScore: number | null;
  submissionFeedback: string | null;
  submissionSummary: string | null;
};

export function FamilyStudentDetailClient({
  studentId,
}: {
  studentId: string;
}) {
  const id = studentId;
  const [student, setStudent] = useState<StudentSummary | null>(null);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [activeTab, setActiveTab] = useState<"progress" | "portfolio" | "contact">("progress");
  const [loadingStudent, setLoadingStudent] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoadingStudent(true);
    fetch(`/api/family/students/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(setStudent)
      .finally(() => setLoadingStudent(false));
  }, [id]);

  useEffect(() => {
    if (!id || !student) return;
    const needsProgress = student.canViewGrades;
    const needsPortfolio = student.canViewPortfolio;
    if (!needsProgress && !needsPortfolio) return;
    if (needsProgress) setLoadingProgress(true);
    if (needsPortfolio) setLoadingPortfolio(true);
    const promises: Promise<void>[] = [];
    if (needsProgress) {
      promises.push(
        fetch(`/api/family/students/${id}/progress`)
          .then((res) => (res.ok ? res.json() : { assignments: [] }))
          .then((data) => setAssignments(data.assignments ?? []))
          .finally(() => setLoadingProgress(false))
      );
    }
    if (needsPortfolio) {
      promises.push(
        fetch(`/api/family/students/${id}/portfolio`)
          .then((res) => (res.ok ? res.json() : { projects: [] }))
          .then((data) => setProjects(data.projects ?? []))
          .finally(() => setLoadingPortfolio(false))
      );
    }
    Promise.all(promises);
  }, [id, student]);

  if (!studentId) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center text-muted-foreground">
        Student not found.
      </div>
    );
  }

  if (loadingStudent || !student) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const tabs = [
    ...(student.canViewGrades ? [{ id: "progress" as const, label: "Progress & grades" }] : []),
    ...(student.canViewPortfolio ? [{ id: "portfolio" as const, label: "Portfolio" }] : []),
    ...(student.canCommunicate ? [{ id: "contact" as const, label: "Contact" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/family"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Back to My students"
          >
            ←
          </Link>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-semibold text-primary">
            {student.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">{student.name}</h1>
            <p className="text-sm text-muted-foreground">
              {student.sections.map((s) => s.grade || s.name).filter(Boolean).join(", ") || "—"}
            </p>
          </div>
        </div>
      </div>

      {tabs.length > 0 ? (
        <>
          <div className="flex gap-1 rounded-lg border border-border bg-muted/30 p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "progress" && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-4 py-3">
                <h2 className="font-medium text-foreground">Assignments & grades</h2>
                <p className="text-xs text-muted-foreground">Read-only view of submitted work and scores.</p>
              </div>
              <div className="overflow-x-auto">
                {loadingProgress ? (
                  <div className="flex justify-center py-12">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : assignments.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    No assignments yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/20">
                        <th className="px-4 py-3 text-left font-medium text-foreground">Assignment</th>
                        <th className="px-4 py-3 text-left font-medium text-foreground">Subject</th>
                        <th className="px-4 py-3 text-left font-medium text-foreground">Due</th>
                        <th className="px-4 py-3 text-left font-medium text-foreground">Status</th>
                        <th className="px-4 py-3 text-right font-medium text-foreground">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((a) => {
                        const score = a.submission?.teacherScore ?? a.submission?.autoScore;
                        const scoreStr =
                          score != null ? `${score} / ${a.maxPoints}` : "—";
                        const hasDetails = a.description || a.submission?.learnerSummary || a.submission?.attachmentUrl;
                        return (
                          <tr key={a.id} className="border-b border-border/80 hover:bg-muted/20">
                            <td className="px-4 py-3">
                              <div className="font-medium text-foreground">{a.title}</div>
                              {hasDetails && (
                                <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                  {a.description && (
                                    <p className="line-clamp-2">{a.description}</p>
                                  )}
                                  {a.submission?.learnerSummary && (
                                    <p><span className="font-medium text-foreground">What they did: </span>{a.submission.learnerSummary}</p>
                                  )}
                                  {a.submission?.attachmentUrl && (
                                    <a
                                      href={a.submission.attachmentUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-primary hover:underline"
                                    >
                                      {a.submission.attachmentName || "View attachment"}
                                    </a>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{a.subject}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : "—"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                  a.submission?.status === "GRADED"
                                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                                    : a.submission?.status === "SUBMITTED" || a.submission?.status === "LATE"
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                      : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {a.submission?.status ?? "Not submitted"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-foreground">
                              {scoreStr}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === "portfolio" && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border bg-muted/30 px-4 py-3">
                <h2 className="font-medium text-foreground">Projects</h2>
                <p className="text-xs text-muted-foreground">Projects, submissions, and scores (coding, documents, presentations, design).</p>
              </div>
              <div className="p-4">
                {loadingPortfolio ? (
                  <div className="flex justify-center py-12">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : projects.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No projects yet.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-border bg-muted/20 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-medium text-foreground truncate">{p.title}</h3>
                          <span className="shrink-0 rounded bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                            {p.type}
                          </span>
                        </div>
                        {p.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {p.description}
                          </p>
                        )}
                        {p.dueDate && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Due {new Date(p.dueDate).toLocaleDateString()}
                          </p>
                        )}
                        {p.submittedAt && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Submitted {new Date(p.submittedAt).toLocaleDateString()}
                          </p>
                        )}
                        {p.submissionSummary && (
                          <p className="mt-2 line-clamp-2 text-xs text-foreground">
                            {p.submissionSummary}
                          </p>
                        )}
                        {p.submissionAttachmentName && (
                          <p className="mt-1 text-xs text-primary">
                            📎 {p.submissionAttachmentName}
                          </p>
                        )}
                        {p.submissionScore != null && (
                          <p className="mt-2 text-sm font-medium text-foreground">
                            Score: {p.submissionScore} / 100
                          </p>
                        )}
                        {p.submissionFeedback && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {p.submissionFeedback}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-muted-foreground">
                          Updated {new Date(p.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "contact" && (
            <div className="rounded-2xl border border-border bg-card p-6">
              <h2 className="font-medium text-foreground">Contact</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Use your school’s usual channels (email, parent portal, or office) to communicate
                with teachers or staff. This permission indicates you are allowed to communicate
                about this student.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          You don’t have permission to view grades, portfolio, or contact for this student.
        </div>
      )}
    </div>
  );
}
