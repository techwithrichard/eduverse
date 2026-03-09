"use client";

/**
 * Academic structure: tree, section cards, shared teacher indicator,
 * drag-drop move student between sections, reorder sections, bulk move with conflict UI (requirements 6.4).
 */
import { useState, useCallback } from "react";
import { Button } from "@eduverse/ui";

interface SectionNode {
  id: string;
  name: string;
  room: string | null;
  maxCapacity: number;
  enrolled: number;
  teacherName: string | null;
  teacherId: string | null;
  staffed: boolean;
  sharedTeacher?: boolean;
  schedules: { subject: string; time: string }[];
}

interface GradeLevelNode {
  id: string;
  name: string;
  sequence: number;
  sections: SectionNode[];
}

interface YearNode {
  id: string;
  name: string;
  isCurrent: boolean;
  gradeLevels: GradeLevelNode[];
}

export function AcademicStructureClient({ tree }: { tree: YearNode[] }) {
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(
    new Set(tree[0]?.gradeLevels.map((g) => g.id) ?? [])
  );
  const [sectionOrder, setSectionOrder] = useState<Record<string, string[]>>({});
  const [savingOrder, setSavingOrder] = useState<string | null>(null);

  const toggle = (id: string) => {
    setExpandedGrades((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getOrderedSections = useCallback(
    (grade: GradeLevelNode): SectionNode[] => {
      const key = grade.id;
      const order = sectionOrder[key];
      if (!order?.length) return grade.sections;
      const byId = new Map(grade.sections.map((s) => [s.id, s]));
      return order.map((id) => byId.get(id)).filter(Boolean) as SectionNode[];
    },
    [sectionOrder]
  );

  const handleReorder = useCallback(
    async (gradeLevelId: string, newOrder: SectionNode[]) => {
      const sectionIds = newOrder.map((s) => s.id);
      setSectionOrder((prev) => ({ ...prev, [gradeLevelId]: sectionIds }));
      setSavingOrder(gradeLevelId);
      try {
        const res = await fetch("/api/admin/academic/reorder-sections", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ gradeLevelId, sectionIds }),
        });
        if (!res.ok) throw new Error("Failed to reorder");
      } catch {
        setSectionOrder((prev) => {
          const next = { ...prev };
          delete next[gradeLevelId];
          return next;
        });
      } finally {
        setSavingOrder(null);
      }
    },
    []
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Academic Structure</h1>
      <p className="text-sm text-muted-foreground">
        Grade levels and sections. ● Fully staffed · ⚠️ Unassigned/overcapacity · 🔄 Shared teacher (hover).
        Drag students between sections; drag sections to reorder.
      </p>

      <div className="rounded-lg border border-border bg-card p-4">
        {tree.map((year) => (
          <div key={year.id} className="mb-6 last:mb-0">
            <h2 className="mb-3 font-semibold text-foreground">
              {year.name}
              {year.isCurrent && (
                <span className="ml-2 rounded bg-primary/20 px-2 py-0.5 text-xs text-primary">
                  Current
                </span>
              )}
            </h2>
            {year.gradeLevels.map((grade) => {
              const isOpen = expandedGrades.has(grade.id);
              const orderedSections = getOrderedSections(grade);
              return (
                <div key={grade.id} className="ml-2 border-l border-border pl-4">
                  <div className="flex w-full items-center gap-2 py-2">
                    <button
                      type="button"
                      onClick={() => toggle(grade.id)}
                      className="flex flex-1 items-center gap-2 text-left font-medium text-foreground hover:bg-accent/50"
                    >
                      <span className="text-muted-foreground">{isOpen ? "▼" : "▶"}</span>
                      {grade.name}
                      <span className="text-sm font-normal text-muted-foreground">
                        ({grade.sections.length} section{grade.sections.length !== 1 ? "s" : ""})
                      </span>
                    </button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      + Add Section
                    </Button>
                  </div>
                  {isOpen && (
                    <SectionList
                      gradeLevelId={grade.id}
                      sections={orderedSections}
                      allSectionsInGrade={grade.sections}
                      onReorder={(newOrder) => handleReorder(grade.id, newOrder)}
                      savingOrder={savingOrder === grade.id}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionList({
  gradeLevelId,
  sections,
  allSectionsInGrade,
  onReorder,
  savingOrder,
}: {
  gradeLevelId: string;
  sections: SectionNode[];
  allSectionsInGrade: SectionNode[];
  onReorder: (newOrder: SectionNode[]) => void;
  savingOrder: boolean;
}) {
  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, sectionId: string) => {
    setDraggedSectionId(sectionId);
    e.dataTransfer.setData("text/plain", sectionId);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleDragOver = (e: React.DragEvent, sectionId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverSectionId(sectionId);
  };
  const handleDragLeave = () => setDragOverSectionId(null);
  const handleDrop = (e: React.DragEvent, targetSectionId: string) => {
    e.preventDefault();
    setDraggedSectionId(null);
    setDragOverSectionId(null);
    const sourceId = e.dataTransfer.getData("text/plain");
    if (!sourceId || sourceId === targetSectionId) return;
    const sourceIdx = sections.findIndex((s) => s.id === sourceId);
    const targetIdx = sections.findIndex((s) => s.id === targetSectionId);
    if (sourceIdx === -1 || targetIdx === -1) return;
    const next = [...sections];
    const [removed] = next.splice(sourceIdx, 1);
    next.splice(targetIdx, 0, removed);
    onReorder(next);
  };
  const handleDragEnd = () => {
    setDraggedSectionId(null);
    setDragOverSectionId(null);
  };

  return (
    <div className="space-y-2 pb-4">
      {sections.map((section) => (
        <div
          key={section.id}
          draggable
          onDragStart={(e) => handleDragStart(e, section.id)}
          onDragOver={(e) => handleDragOver(e, section.id)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, section.id)}
          onDragEnd={handleDragEnd}
          className={`rounded border transition ${
            dragOverSectionId === section.id
              ? "border-primary bg-primary/10"
              : draggedSectionId === section.id
                ? "opacity-60"
                : "border-border"
          }`}
        >
          <SectionCard
            section={section}
            otherSectionsInGrade={allSectionsInGrade.filter((s) => s.id !== section.id)}
            gradeLevelId={gradeLevelId}
          />
        </div>
      ))}
      {savingOrder && <p className="text-xs text-muted-foreground">Saving order…</p>}
    </div>
  );
}

function SectionCard({
  section,
  otherSectionsInGrade,
  gradeLevelId,
}: {
  section: SectionNode;
  otherSectionsInGrade: SectionNode[];
  gradeLevelId: string;
}) {
  const capacity = `${section.enrolled}/${section.maxCapacity}`;
  const overcapacity = section.enrolled > section.maxCapacity;
  const unassigned = !section.staffed;
  const [showStudents, setShowStudents] = useState(false);
  const [students, setStudents] = useState<{ id: string; studentId: string; student: { id: string; email: string; profile: unknown } }[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [bulkMove, setBulkMove] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [targetSectionId, setTargetSectionId] = useState("");
  const [moveResult, setMoveResult] = useState<{ ok: number; conflicts: string[] } | null>(null);

  const loadStudents = () => {
    if (showStudents && students.length > 0) return;
    setLoadingStudents(true);
    fetch(`/api/admin/academic/section-enrollments?sectionId=${section.id}`)
      .then((r) => r.json())
      .then((data) => {
        setStudents(data.enrollments ?? []);
        setLoadingStudents(false);
      })
      .catch(() => setLoadingStudents(false));
  };

  const handleMoveStudent = async (studentId: string, toSectionId: string) => {
    try {
      const res = await fetch("/api/admin/academic/move-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          fromSectionId: section.id,
          toSectionId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStudents((prev) => prev.filter((e) => e.studentId !== studentId));
        return { ok: true };
      }
      return { ok: false, error: data.error, code: data.code };
    } catch {
      return { ok: false, error: "Request failed" };
    }
  };

  const handleBulkMove = async () => {
    if (!targetSectionId || selectedStudentIds.size === 0) return;
    const studentIdList = [...selectedStudentIds];
    const results = await Promise.all(
      studentIdList.map((studentId) => handleMoveStudent(studentId, targetSectionId))
    );
    const conflicts: string[] = [];
    let ok = 0;
    results.forEach((result, i) => {
      if (result.ok) ok++;
      else if (result.code === "OVER_CAPACITY" || result.code === "ALREADY_ENROLLED") {
        const studentId = studentIdList[i];
        const email = students.find((e) => e.studentId === studentId)?.student?.email ?? studentId;
        conflicts.push(`${email}: ${result.error}`);
      }
    });
    setMoveResult({ ok, conflicts });
    setSelectedStudentIds(new Set());
    if (ok > 0) loadStudents();
  };

  const profile = (p: unknown) => {
    const o = (p as { firstName?: string; lastName?: string }) ?? {};
    return [o.firstName, o.lastName].filter(Boolean).join(" ") || "—";
  };

  return (
    <div className="ml-6 rounded-md border border-border bg-background/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-foreground">{section.name}</span>
        <span className="text-sm text-muted-foreground">({capacity})</span>
        {section.teacherName ? (
          <span className="text-sm text-foreground" title={section.sharedTeacher ? "Shared teacher (teaches in multiple sections)" : undefined}>
            ● {section.teacherName}
            {section.sharedTeacher && (
              <span className="ml-1 text-muted-foreground" title="Teaches in multiple sections">🔄</span>
            )}
          </span>
        ) : (
          <span className="text-sm text-amber-600 dark:text-amber-400">⚠️ UNASSIGNED</span>
        )}
        {overcapacity && (
          <span className="text-xs text-red-600 dark:text-red-400">Overcapacity</span>
        )}
      </div>
      {section.schedules.length > 0 && (
        <div className="mt-1 text-xs text-muted-foreground">
          {section.schedules.map((s, i) => (
            <span key={i}>
              {s.subject}: {s.time}
              {i < section.schedules.length - 1 ? " · " : ""}
            </span>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" size="sm">Edit</Button>
        <Button variant="ghost" size="sm">View</Button>
        {unassigned && <Button size="sm">Assign Teacher</Button>}
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setShowStudents(!showStudents);
            if (!showStudents) loadStudents();
          }}
        >
          {showStudents ? "Hide" : "Show"} students
        </Button>
        {showStudents && students.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => setBulkMove(!bulkMove)}>
            Bulk move
          </Button>
        )}
      </div>

      {showStudents && (
        <div className="mt-3 border-t border-border pt-3">
          {loadingStudents ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Students (drag to another section)</p>
              {bulkMove && (
                <div className="mb-2 rounded border border-border bg-muted/30 p-2">
                  <p className="text-xs font-medium">Bulk move selected to:</p>
                  <select
                    value={targetSectionId}
                    onChange={(e) => setTargetSectionId(e.target.value)}
                    className="mt-1 rounded border border-input bg-background px-2 py-1 text-sm"
                  >
                    <option value="">Select section</option>
                    {otherSectionsInGrade.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.enrolled}/{s.maxCapacity})
                      </option>
                    ))}
                  </select>
                  <Button size="sm" className="ml-2" onClick={handleBulkMove} disabled={selectedStudentIds.size === 0 || !targetSectionId}>
                    Move {selectedStudentIds.size} student(s)
                  </Button>
                  {moveResult && (
                    <p className="mt-1 text-xs">
                      Moved {moveResult.ok}. {moveResult.conflicts.length > 0 && (
                        <span className="text-amber-600">Conflicts: {moveResult.conflicts.join("; ")}</span>
                      )}
                    </p>
                  )}
                </div>
              )}
              <StudentList
                enrollments={students}
                currentSectionId={section.id}
                otherSections={otherSectionsInGrade}
                onMove={handleMoveStudent}
                bulkMove={bulkMove}
                selectedIds={selectedStudentIds}
                onToggleSelect={(id) => {
                  setSelectedStudentIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  });
                }}
                onRemoved={() => loadStudents()}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function StudentList({
  enrollments,
  currentSectionId,
  otherSections,
  onMove,
  bulkMove,
  selectedIds,
  onToggleSelect,
  onRemoved,
}: {
  enrollments: { id: string; studentId: string; student: { id: string; email: string; profile: unknown } }[];
  currentSectionId: string;
  otherSections: SectionNode[];
  onMove: (studentId: string, toSectionId: string) => Promise<{ ok: boolean; error?: string; code?: string }>;
  bulkMove: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onRemoved: () => void;
}) {
  const [draggedStudentId, setDraggedStudentId] = useState<string | null>(null);
  const [dropTargetSectionId, setDropTargetSectionId] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  const profile = (p: unknown) => {
    const o = (p as { firstName?: string; lastName?: string }) ?? {};
    return [o.firstName, o.lastName].filter(Boolean).join(" ") || "—";
  };

  const handleStudentDrop = async (e: React.DragEvent, toSectionId: string) => {
    e.preventDefault();
    setDropTargetSectionId(null);
    const studentId = e.dataTransfer.getData("text/plain");
    if (!studentId || toSectionId === currentSectionId) return;
    setMoving(studentId);
    const result = await onMove(studentId, toSectionId);
    setMoving(null);
    setDraggedStudentId(null);
    if (result.ok) onRemoved();
    else if (result.error) alert(result.error);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {enrollments.map((e) => (
        <div
          key={e.id}
          draggable
          onDragStart={(ev) => {
            setDraggedStudentId(e.studentId);
            ev.dataTransfer.setData("text/plain", e.studentId);
            ev.dataTransfer.effectAllowed = "move";
          }}
          onDragEnd={() => setDraggedStudentId(null)}
          className={`flex items-center gap-2 rounded border border-border bg-background px-2 py-1 text-sm ${
            moving === e.studentId ? "opacity-50" : ""
          }`}
        >
          {bulkMove && (
            <input
              type="checkbox"
              checked={selectedIds.has(e.studentId)}
              onChange={() => onToggleSelect(e.studentId)}
            />
          )}
          <span className="cursor-move" title="Drag to another section">
            {profile(e.student.profile)} ({e.student.email})
          </span>
        </div>
      ))}
      {otherSections.map((s) => (
        <div
          key={s.id}
          onDragOver={(ev) => {
            ev.preventDefault();
            ev.dataTransfer.dropEffect = "move";
            setDropTargetSectionId(s.id);
          }}
          onDragLeave={() => setDropTargetSectionId(null)}
          onDrop={(ev) => handleStudentDrop(ev, s.id)}
          className={`rounded border border-dashed px-2 py-1 text-xs ${
            dropTargetSectionId === s.id ? "border-primary bg-primary/10" : "border-border"
          }`}
        >
          Drop → {s.name}
        </div>
      ))}
    </div>
  );
}
