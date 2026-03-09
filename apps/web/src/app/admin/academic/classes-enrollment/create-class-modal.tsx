"use client";

import { useState } from "react";
import { Button } from "@eduverse/ui";

type Year = { id: string; name: string; startDate: string; endDate: string; isCurrent: boolean; status: string };
type Branch = { id: string; name: string };

type SectionInput = { name: string; capacity: number; room: string };

type Props = {
  onClose: () => void;
  onCreated: () => void;
  years: Year[];
  branches: Branch[];
};

const CLASS_TYPES = [
  { value: "GRADE_BASED", label: "Grade-based" },
  { value: "STREAM_BASED", label: "Stream-based" },
  { value: "CUSTOM", label: "Custom" },
] as const;

export function CreateClassModal({ onClose, onCreated, years, branches }: Props) {
  const [name, setName] = useState("");
  const [classType, setClassType] = useState<"GRADE_BASED" | "STREAM_BASED" | "CUSTOM">("GRADE_BASED");
  const [academicYearId, setAcademicYearId] = useState(years[0]?.id ?? "");
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [sections, setSections] = useState<SectionInput[]>([{ name: "", capacity: 30, room: "" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addSection = () => setSections((s) => [...s, { name: "", capacity: 30, room: "" }]);
  const removeSection = (i: number) => setSections((s) => s.filter((_, idx) => idx !== i));
  const updateSection = (i: number, field: keyof SectionInput, value: string | number) => {
    setSections((s) => {
      const next = [...s];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Class name is required");
      return;
    }
    if (!academicYearId) {
      setError("Please select an academic year");
      return;
    }
    if (!branchId) {
      setError("Please select a school (branch)");
      return;
    }
    const validSections = sections.filter((s) => s.name.trim());
    if (validSections.some((s) => !s.name.trim())) {
      setError("Section names cannot be empty if added");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/academic/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academicYearId,
          name: name.trim(),
          classType,
          description: description.trim() || undefined,
          branchId,
          sections: validSections.length > 0 ? validSections.map((s) => ({ name: s.name.trim(), capacity: s.capacity, room: s.room || undefined })) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to create class");
        return;
      }
      onCreated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="create-class-title">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-background shadow-lg">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background px-6 py-4">
          <h2 id="create-class-title" className="text-lg font-semibold text-foreground">Create New Class</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Close">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-foreground">Class configuration</h3>
            <div>
              <label className="block text-sm font-medium text-foreground">Class name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="e.g. Grade 11, Science Stream"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground">Academic year *</label>
                <select
                  value={academicYearId}
                  onChange={(e) => setAcademicYearId(e.target.value)}
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                >
                  {years.map((y) => (
                    <option key={y.id} value={y.id}>{y.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground">School (branch) *</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground">Type</label>
                <select
                  value={classType}
                  onChange={(e) => setClassType(e.target.value as typeof classType)}
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                >
                  {CLASS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="Optional description"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-4">
            <h3 className="text-sm font-medium text-foreground">Define sections</h3>
            {sections.map((sec, i) => (
              <div key={i} className="rounded-lg border border-border bg-muted/30 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Section {i + 1}</span>
                  {sections.length > 1 && (
                    <button type="button" onClick={() => removeSection(i)} className="text-xs text-muted-foreground hover:text-destructive">
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs text-muted-foreground">Name</label>
                    <input
                      type="text"
                      value={sec.name}
                      onChange={(e) => updateSection(i, "name", e.target.value)}
                      className="mt-0.5 w-full rounded border border-input bg-background px-2 py-1.5 text-sm"
                      placeholder="e.g. Section A, PCM"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground">Capacity</label>
                    <input
                      type="number"
                      min={1}
                      value={sec.capacity}
                      onChange={(e) => updateSection(i, "capacity", parseInt(e.target.value, 10) || 30)}
                      className="mt-0.5 w-full rounded border border-input bg-background px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs text-muted-foreground">Room</label>
                    <input
                      type="text"
                      value={sec.room}
                      onChange={(e) => updateSection(i, "room", e.target.value)}
                      className="mt-0.5 w-full rounded border border-input bg-background px-2 py-1.5 text-sm"
                      placeholder="Optional"
                    />
                  </div>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addSection}>
              + Add another section
            </Button>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create class & sections"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
