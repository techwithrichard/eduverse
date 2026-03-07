"use client";

/**
 * Academic structure: tree view (grade levels → sections), section cards (capacity, teacher, status) (requirements 6.4).
 */
import { useState } from "react";
import { Button } from "@eduverse/ui";

interface SectionNode {
  id: string;
  name: string;
  room: string | null;
  maxCapacity: number;
  enrolled: number;
  teacherName: string | null;
  staffed: boolean;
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
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set(tree[0]?.gradeLevels.map((g) => g.id) ?? []));

  const toggle = (id: string) => {
    setExpandedGrades((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Academic Structure</h1>
      <p className="text-sm text-muted-foreground">
        Grade levels and sections. Section cards show capacity, teacher, and status.
      </p>

      <div className="rounded-lg border border-border bg-card p-4">
        {tree.map((year) => (
          <div key={year.id} className="mb-6 last:mb-0">
            <h2 className="mb-3 font-semibold text-foreground">
              {year.name}
              {year.isCurrent && (
                <span className="ml-2 rounded bg-primary/20 px-2 py-0.5 text-xs text-primary">Current</span>
              )}
            </h2>
            {year.gradeLevels.map((grade) => {
              const isOpen = expandedGrades.has(grade.id);
              return (
                <div key={grade.id} className="ml-2 border-l border-border pl-4">
                  <button
                    type="button"
                    onClick={() => toggle(grade.id)}
                    className="flex w-full items-center gap-2 py-2 text-left font-medium text-foreground hover:bg-accent/50"
                  >
                    <span className="text-muted-foreground">{isOpen ? "▼" : "▶"}</span>
                    {grade.name}
                    <span className="text-sm font-normal text-muted-foreground">
                      ({grade.sections.length} section{grade.sections.length !== 1 ? "s" : ""})
                    </span>
                    <Button variant="outline" size="sm" className="ml-auto" onClick={(e) => e.stopPropagation()}>
                      + Add Section
                    </Button>
                  </button>
                  {isOpen && (
                    <div className="space-y-2 pb-4">
                      {grade.sections.map((section) => (
                        <SectionCard key={section.id} section={section} />
                      ))}
                    </div>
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

function SectionCard({ section }: { section: SectionNode }) {
  const capacity = `${section.enrolled}/${section.maxCapacity}`;
  const overcapacity = section.enrolled > section.maxCapacity;
  const unassigned = !section.staffed;

  return (
    <div className="ml-6 rounded-md border border-border bg-background/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-foreground">{section.name}</span>
        <span className="text-sm text-muted-foreground">({capacity})</span>
        {section.teacherName ? (
          <span className="text-sm text-foreground">● {section.teacherName}</span>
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
      <div className="mt-2 flex gap-2">
        <Button variant="outline" size="sm">
          Edit
        </Button>
        <Button variant="ghost" size="sm">
          View
        </Button>
        {unassigned && (
          <Button size="sm">Assign Teacher</Button>
        )}
      </div>
    </div>
  );
}
