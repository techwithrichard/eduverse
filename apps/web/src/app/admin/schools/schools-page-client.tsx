"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@eduverse/ui";
import type { SchoolWithStreams } from "./page";

interface SchoolsPageClientProps {
  initialSchools: SchoolWithStreams[];
}

export function SchoolsPageClient({ initialSchools }: SchoolsPageClientProps) {
  const router = useRouter();
  const [schools, setSchools] = useState(initialSchools);
  useEffect(() => setSchools(initialSchools), [initialSchools]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addSchoolOpen, setAddSchoolOpen] = useState(false);
  const [addSchoolName, setAddSchoolName] = useState("");
  const [addSchoolLocation, setAddSchoolLocation] = useState("");
  const [addSchoolTimezone, setAddSchoolTimezone] = useState("UTC");
  const [creatingSchool, setCreatingSchool] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editTimezone, setEditTimezone] = useState("");
  const [savingSchool, setSavingSchool] = useState(false);
  const [addStreamSchoolId, setAddStreamSchoolId] = useState<string | null>(null);
  const [addStreamName, setAddStreamName] = useState("");
  const [creatingStream, setCreatingStream] = useState(false);
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);
  const [editStreamName, setEditStreamName] = useState("");
  const [savingStream, setSavingStream] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => router.refresh();

  async function handleCreateSchool() {
    const name = addSchoolName.trim();
    if (!name) return;
    setError(null);
    setCreatingSchool(true);
    try {
      const res = await fetch("/api/admin/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location: addSchoolLocation.trim() || undefined,
          timezone: addSchoolTimezone.trim() || "UTC",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to create school");
        return;
      }
      setAddSchoolOpen(false);
      setAddSchoolName("");
      setAddSchoolLocation("");
      setAddSchoolTimezone("UTC");
      refresh();
    } finally {
      setCreatingSchool(false);
    }
  }

  function startEditSchool(s: SchoolWithStreams) {
    setEditingSchoolId(s.id);
    setEditName(s.name);
    setEditLocation(s.location ?? "");
    setEditTimezone(s.timezone);
    setError(null);
  }

  async function handleSaveSchool() {
    if (!editingSchoolId) return;
    const name = editName.trim();
    if (!name) return;
    setError(null);
    setSavingSchool(true);
    try {
      const res = await fetch(`/api/admin/branches/${editingSchoolId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location: editLocation.trim() || null,
          timezone: editTimezone.trim() || "UTC",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update school");
        return;
      }
      setEditingSchoolId(null);
      refresh();
    } finally {
      setSavingSchool(false);
    }
  }

  async function handleDeleteSchool(id: string) {
    if (!confirm("Delete this school? Sections must be moved or removed first.")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/branches/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to delete school");
        return;
      }
      setExpandedId((prev) => (prev === id ? null : prev));
      refresh();
    } catch {
      setError("Failed to delete school");
    }
  }

  async function handleCreateStream(branchId: string) {
    const name = addStreamName.trim();
    if (!name) return;
    setError(null);
    setCreatingStream(true);
    try {
      const res = await fetch(`/api/admin/branches/${branchId}/streams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to create stream");
        return;
      }
      setAddStreamSchoolId(null);
      setAddStreamName("");
      refresh();
    } finally {
      setCreatingStream(false);
    }
  }

  function startEditStream(stream: { id: string; name: string }, branchId: string) {
    setEditingStreamId(stream.id);
    setEditStreamName(stream.name);
    setError(null);
  }

  async function handleSaveStream() {
    if (!editingStreamId) return;
    const school = schools.find((s) => s.streams.some((st) => st.id === editingStreamId));
    if (!school) return;
    const name = editStreamName.trim();
    if (!name) return;
    setError(null);
    setSavingStream(true);
    try {
      const res = await fetch(`/api/admin/branches/${school.id}/streams/${editingStreamId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update stream");
        return;
      }
      setEditingStreamId(null);
      refresh();
    } finally {
      setSavingStream(false);
    }
  }

  async function handleDeleteStream(branchId: string, streamId: string) {
    if (!confirm("Delete this stream? Sections must be reassigned or removed first.")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/branches/${branchId}/streams/${streamId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to delete stream");
        return;
      }
      refresh();
    } catch {
      setError("Failed to delete stream");
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setAddSchoolOpen(true)}>
          Add school
        </Button>
      </div>

      {addSchoolOpen && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 font-medium text-foreground">Add school</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Name *</label>
              <input
                type="text"
                value={addSchoolName}
                onChange={(e) => setAddSchoolName(e.target.value)}
                placeholder="e.g. Main Campus"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Location</label>
              <input
                type="text"
                value={addSchoolLocation}
                onChange={(e) => setAddSchoolLocation(e.target.value)}
                placeholder="Address or building"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Timezone</label>
              <input
                type="text"
                value={addSchoolTimezone}
                onChange={(e) => setAddSchoolTimezone(e.target.value)}
                placeholder="UTC"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={handleCreateSchool} disabled={creatingSchool || !addSchoolName.trim()}>
              {creatingSchool ? "Creating…" : "Create"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAddSchoolOpen(false)} disabled={creatingSchool}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border bg-card">
        <ul className="divide-y divide-border">
          {schools.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">
              No schools yet. Add a school to get started.
            </li>
          )}
          {schools.map((school) => (
            <li key={school.id}>
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setExpandedId((prev) => (prev === school.id ? null : school.id))}
                  className="flex flex-1 items-center gap-2 text-left font-medium text-foreground hover:bg-accent/50"
                >
                  <span className="text-muted-foreground">{expandedId === school.id ? "▼" : "▶"}</span>
                  <span>{school.name}</span>
                  {school.location && (
                    <span className="text-sm font-normal text-muted-foreground">— {school.location}</span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {school.sectionCount} section(s) · {school.streams.length} stream(s)
                  </span>
                </button>
                {editingSchoolId === school.id ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveSchool} disabled={savingSchool}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingSchoolId(null)} disabled={savingSchool}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEditSchool(school)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDeleteSchool(school.id)}
                      disabled={school.sectionCount > 0}
                      title={school.sectionCount > 0 ? "Remove sections first" : "Delete school"}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
              {editingSchoolId === school.id && (
                <div className="border-t border-border bg-muted/30 px-4 py-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-sm text-muted-foreground">Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-muted-foreground">Location</label>
                      <input
                        type="text"
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm text-muted-foreground">Timezone</label>
                      <input
                        type="text"
                        value={editTimezone}
                        onChange={(e) => setEditTimezone(e.target.value)}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
              {expandedId === school.id && editingSchoolId !== school.id && (
                <div className="border-t border-border bg-muted/20 px-4 py-3">
                  <h4 className="mb-2 text-sm font-medium text-foreground">Streams / branches</h4>
                  <ul className="mb-3 space-y-1">
                    {school.streams.length === 0 && (
                      <li className="text-sm text-muted-foreground">No streams. Add one below.</li>
                    )}
                    {school.streams.map((stream) => (
                      <li key={stream.id} className="flex items-center justify-between gap-2 rounded py-1">
                        {editingStreamId === stream.id ? (
                          <>
                            <input
                              type="text"
                              value={editStreamName}
                              onChange={(e) => setEditStreamName(e.target.value)}
                              className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
                            />
                            <Button size="sm" onClick={handleSaveStream} disabled={savingStream}>
                              Save
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditingStreamId(null)}>
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <>
                            <span className="text-sm">{stream.name}</span>
                            <div className="flex gap-1">
                              <Button size="sm" variant="ghost" onClick={() => startEditStream(stream, school.id)}>
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => handleDeleteStream(school.id, stream.id)}
                              >
                                Delete
                              </Button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  {addStreamSchoolId === school.id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={addStreamName}
                        onChange={(e) => setAddStreamName(e.target.value)}
                        placeholder="Stream name"
                        className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                      />
                      <Button size="sm" onClick={() => handleCreateStream(school.id)} disabled={creatingStream || !addStreamName.trim()}>
                        {creatingStream ? "Adding…" : "Add"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setAddStreamSchoolId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setAddStreamSchoolId(school.id)}>
                      Add stream
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
