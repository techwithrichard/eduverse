"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@eduverse/ui";
import { CreateAssignmentModal } from "./create-assignment-modal";
import { SubmissionsQueue } from "./submissions-queue";

type Schedule = {
  id: string;
  sectionId: string;
  subjectId: string;
  section: { id: string; name: string; gradeLevel: { name: string } };
  subject: { id: string; code: string; name: string };
  assignmentCount: number;
};

type Assignment = {
  id: string;
  scheduleId: string;
  title: string;
  description: string | null;
  type: string;
  dueDate: string | null;
  maxPoints: number;
  allowLateSubmit: boolean;
  _count?: { submissions: number };
};

export function AssignmentsPageClient() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [scheduleAssignments, setScheduleAssignments] = useState<Record<string, Assignment[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [gradingAssignmentId, setGradingAssignmentId] = useState<string | null>(null);

  const fetchSchedules = useCallback(async () => {
    try {
      const res = await fetch("/api/schedules");
      if (res.ok) {
        const data = await res.json();
        setSchedules(data);
        if (data.length && !selectedScheduleId) setSelectedScheduleId(data[0].id);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selectedScheduleId]);

  const fetchAssignments = useCallback(async (scheduleId: string) => {
    try {
      const res = await fetch(`/api/assignments?scheduleId=${encodeURIComponent(scheduleId)}`);
      if (res.ok) {
        const data = await res.json();
        setScheduleAssignments((prev) => ({ ...prev, [scheduleId]: data }));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  useEffect(() => {
    if (selectedScheduleId) fetchAssignments(selectedScheduleId);
  }, [selectedScheduleId, fetchAssignments]);

  const handleCreated = () => {
    setCreateModalOpen(false);
    if (selectedScheduleId) fetchAssignments(selectedScheduleId);
  };

  const handleDeleted = () => {
    if (selectedScheduleId) fetchAssignments(selectedScheduleId);
  };

  const assignments = selectedScheduleId ? scheduleAssignments[selectedScheduleId] ?? [] : [];

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        Loading…
      </div>
    );
  }

  if (gradingAssignmentId) {
    return (
      <SubmissionsQueue
        assignmentId={gradingAssignmentId}
        onClose={() => setGradingAssignmentId(null)}
        onGraded={() => {
          setGradingAssignmentId(null);
          if (selectedScheduleId) fetchAssignments(selectedScheduleId);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-foreground">Class</label>
        <select
          value={selectedScheduleId ?? ""}
          onChange={(e) => setSelectedScheduleId(e.target.value || null)}
          className="rounded border border-input bg-background px-3 py-1.5 text-sm"
        >
          {schedules.map((s) => (
            <option key={s.id} value={s.id}>
              {s.section.gradeLevel.name} — {s.section.name} · {s.subject.code}
            </option>
          ))}
        </select>
        {selectedScheduleId && (
          <Button size="sm" onClick={() => setCreateModalOpen(true)}>
            + Create assignment
          </Button>
        )}
      </div>

      {selectedScheduleId && (
        <div className="rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-3 font-medium text-foreground">Title</th>
                <th className="p-3 font-medium text-foreground">Type</th>
                <th className="p-3 font-medium text-foreground">Due</th>
                <th className="p-3 font-medium text-foreground">Submissions</th>
                <th className="p-3 font-medium text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-muted-foreground">
                    No assignments yet. Create one to get started.
                  </td>
                </tr>
              ) : (
                assignments.map((a) => (
                  <tr key={a.id} className="border-b border-border last:border-0">
                    <td className="p-3 font-medium text-foreground">{a.title}</td>
                    <td className="p-3 text-muted-foreground">{a.type.replace("_", " ")}</td>
                    <td className="p-3 text-muted-foreground">
                      {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="p-3 text-muted-foreground">{a._count?.submissions ?? 0}</td>
                    <td className="p-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setGradingAssignmentId(a.id)}
                      >
                        Grade
                      </Button>
                      <DeleteAssignmentButton assignmentId={a.id} onDeleted={handleDeleted} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {createModalOpen && selectedScheduleId && (
        <CreateAssignmentModal
          scheduleId={selectedScheduleId}
          onClose={() => setCreateModalOpen(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}

function DeleteAssignmentButton({
  assignmentId,
  onDeleted,
}: {
  assignmentId: string;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const handleDelete = async () => {
    if (!confirm("Delete this assignment? Submissions will be removed.")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}`, { method: "DELETE" });
      if (res.ok) onDeleted();
    } finally {
      setDeleting(false);
    }
  };
  return (
    <Button
      size="sm"
      variant="ghost"
      className="ml-1 text-destructive hover:text-destructive"
      onClick={handleDelete}
      disabled={deleting}
    >
      Delete
    </Button>
  );
}
