"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { CreateClassModal } from "./create-class-modal";

type Year = { id: string; name: string; startDate: string; endDate: string; isCurrent: boolean; status: string };
type SectionNode = {
  id: string;
  name: string;
  room: string | null;
  maxCapacity: number;
  enrolled: number;
  branchName: string | null;
  teacherName: string | null;
  schedules: { subject: string; weeklyHours: number | null }[];
};
type GradeLevelNode = {
  id: string;
  name: string;
  sequence: number;
  classType: string;
  description: string | null;
  sections: SectionNode[];
};
type ClassesEnrollmentData = {
  year: { id: string; name: string; startDate: string; endDate: string; isCurrent: boolean; status: string } | null;
  stats: { totalStudents: number; classCount: number; sectionCount: number };
  gradeLevels: GradeLevelNode[];
};

export function ClassesEnrollmentClient() {
  const [years, setYears] = useState<Year[]>([]);
  const [selectedYearId, setSelectedYearId] = useState<string | null>(null);
  const [data, setData] = useState<ClassesEnrollmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedGrades, setExpandedGrades] = useState<Set<string>>(new Set());
  const [filterTab, setFilterTab] = useState<string>("all");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newYearModalOpen, setNewYearModalOpen] = useState(false);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);

  const loadYears = useCallback(async () => {
    const res = await fetch("/api/admin/academic/years");
    if (!res.ok) return;
    const list = await res.json();
    setYears(list);
    if (list.length > 0 && !selectedYearId) {
      const current = list.find((y: Year) => y.isCurrent);
      setSelectedYearId(current?.id ?? list[0].id);
    }
  }, [selectedYearId]);

  const loadData = useCallback(async (yearId: string | null) => {
    if (!yearId) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/academic/classes-enrollment?academicYearId=${yearId}`);
      if (!res.ok) {
        setData(null);
        return;
      }
      const payload = await res.json();
      setData(payload);
      setExpandedGrades((prev) => {
        const next = new Set(prev);
        payload.gradeLevels?.slice(0, 3).forEach((g: GradeLevelNode) => next.add(g.id));
        return next;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBranches = useCallback(async () => {
    const res = await fetch("/api/admin/branches");
    if (!res.ok) return;
    const list = await res.json();
    setBranches(list.map((b: { id: string; name: string }) => ({ id: b.id, name: b.name })));
  }, []);

  useEffect(() => {
    loadYears();
    loadBranches();
  }, [loadYears, loadBranches]);

  useEffect(() => {
    loadData(selectedYearId);
  }, [selectedYearId, loadData]);

  const toggleGrade = (id: string) => {
    setExpandedGrades((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSetCurrentYear = async (yearId: string) => {
    const res = await fetch(`/api/admin/academic/years/${yearId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setCurrent: true }),
    });
    if (res.ok) {
      await loadYears();
      setSelectedYearId(yearId);
    }
  };

  const handleArchiveYear = async (yearId: string) => {
    if (!confirm("Archive this academic year? You can still view it but it will no longer be current.")) return;
    const res = await fetch(`/api/admin/academic/years/${yearId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archive: true }),
    });
    if (res.ok) {
      await loadYears();
      if (selectedYearId === yearId) setSelectedYearId(years.find((y) => y.id !== yearId)?.id ?? null);
      await loadData(selectedYearId ?? null);
    }
  };

  const handleClassCreated = () => {
    loadData(selectedYearId);
    loadYears();
  };

  const gradeLevels = data?.gradeLevels ?? [];
  const stats = data?.stats ?? { totalStudents: 0, classCount: 0, sectionCount: 0 };
  const currentYear = data?.year;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <nav className="text-sm text-muted-foreground">
          <Link href="/admin/dashboard" className="hover:text-foreground">Eduverse</Link>
          <span className="mx-1">›</span>
          <span className="text-foreground">Academic Management</span>
          <span className="mx-1">›</span>
          <span className="text-foreground">Classes & Enrollment</span>
        </nav>
        <h1 className="text-2xl font-bold text-foreground">Classes & Enrollment</h1>
      </div>

      {/* Academic year bar */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-foreground">Academic year</span>
          <select
            value={selectedYearId ?? ""}
            onChange={(e) => setSelectedYearId(e.target.value || null)}
            className="rounded border border-input bg-background px-3 py-2 text-sm"
          >
            {years.map((y) => (
              <option key={y.id} value={y.id}>{y.name}</option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => setNewYearModalOpen(true)}>
            + New year
          </Button>
          {currentYear && !currentYear.isCurrent && currentYear.status !== "ARCHIVED" && (
            <Button variant="outline" size="sm" onClick={() => handleSetCurrentYear(currentYear.id)}>
              Set as current
            </Button>
          )}
          {currentYear && currentYear.status !== "ARCHIVED" && (
            <Button variant="ghost" size="sm" onClick={() => handleArchiveYear(currentYear.id)}>
              Archive year
            </Button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
          {currentYear && (
            <span>
              Status: {currentYear.isCurrent ? "● Active" : currentYear.status === "ARCHIVED" ? "Archived" : "Inactive"}
            </span>
          )}
          <span>{stats.totalStudents} students</span>
          <span>{stats.classCount} classes</span>
          <span>{stats.sectionCount} sections</span>
        </div>
      </div>

      {/* Two columns: Class structure + Quick actions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Class structure</h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : gradeLevels.length === 0 ? (
            <p className="text-sm text-muted-foreground">No classes in this year. Create one below.</p>
          ) : (
            <ul className="space-y-2">
              {gradeLevels.map((g) => {
                const totalEnrolled = g.sections.reduce((s, sec) => s + sec.enrolled, 0);
                return (
                  <li key={g.id} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{g.name}</span>
                    <span className="text-muted-foreground">{totalEnrolled} enrolled</span>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href="/admin/academic/structure" className="mt-3 inline-block text-sm text-primary hover:underline">
            View full structure (drag & drop) →
          </Link>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Quick actions</h2>
          <div className="flex flex-col gap-2">
            <Button size="sm" onClick={() => { loadBranches(); setCreateModalOpen(true); }}>
              + Create class
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/academic/structure">+ Add section</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/users">Bulk enroll students</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/academic/structure">Process promotions</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/schools">Configure streams</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Classes & sections list */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
          <h2 className="text-sm font-semibold text-foreground">Classes & sections</h2>
          <div className="flex gap-1">
            {["all", "Grade 6-8", "Grade 9-10", "Grade 11-12"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterTab(tab)}
                className={`rounded px-2 py-1 text-xs ${filterTab === tab ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
              >
                {tab === "all" ? "All" : tab}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-border">
          {loading ? (
            <div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>
          ) : (
            gradeLevels.map((grade) => {
              const isOpen = expandedGrades.has(grade.id);
              return (
                <div key={grade.id} className="first:border-t-0">
                  <button
                    type="button"
                    onClick={() => toggleGrade(grade.id)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/50"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span className="text-muted-foreground">{isOpen ? "▼" : "▶"}</span>
                      {grade.name}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {grade.sections.length} section{grade.sections.length !== 1 ? "s" : ""}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="bg-muted/20 px-4 pb-3">
                      {grade.sections.map((sec) => (
                        <div
                          key={sec.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-background p-3 text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">├─ {sec.name}</span>
                            <span className="text-muted-foreground">
                              {sec.enrolled}/{sec.maxCapacity} students
                            </span>
                            {sec.room && <span className="text-muted-foreground">· {sec.room}</span>}
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/admin/academic/structure?section=${sec.id}`}>View</Link>
                            </Button>
                            <Button variant="ghost" size="sm">Edit</Button>
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/admin/academic/structure`}>Settings</Link>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {createModalOpen && years.length > 0 && (
        <CreateClassModal
          onClose={() => setCreateModalOpen(false)}
          onCreated={handleClassCreated}
          years={years}
          branches={branches}
        />
      )}

      {newYearModalOpen && (
        <NewYearModal
          onClose={() => setNewYearModalOpen(false)}
          onCreated={() => { setNewYearModalOpen(false); loadYears(); }}
        />
      )}
    </div>
  );
}

function NewYearModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Name required"); return; }
    if (!startDate || !endDate) { setError("Start and end dates required"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/academic/years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), startDate, endDate }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Failed"); return; }
      onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg">
        <h2 className="mb-4 text-lg font-semibold">New academic year</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium">Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border border-input px-3 py-2 text-sm" placeholder="2025-2026" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium">Start date *</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full rounded border border-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium">End date *</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full rounded border border-input px-3 py-2 text-sm" />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
