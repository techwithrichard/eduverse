"use client";

import { useState } from "react";
import { Button } from "@eduverse/ui";

type LinkRow = {
  id: string;
  guardianId: string;
  guardianName: string;
  guardianEmail: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  relationship: string;
  canViewGrades: boolean;
  canViewPortfolio: boolean;
  canCommunicate: boolean;
};

type UserOption = { id: string; name: string; email: string };

export function GuardiansClient({
  initialLinks,
  users,
}: {
  initialLinks: LinkRow[];
  users: UserOption[];
}) {
  const [links, setLinks] = useState(initialLinks);
  const [guardianId, setGuardianId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleAdd() {
    if (!guardianId || !studentId) {
      setError("Select guardian and student.");
      return;
    }
    if (guardianId === studentId) {
      setError("Guardian and student must be different.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/guardian-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guardianId,
          studentId,
          relationship: "GUARDIAN",
          canViewGrades: true,
          canViewPortfolio: true,
          canCommunicate: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to create link.");
        return;
      }
      const guardian = users.find((u) => u.id === guardianId);
      const student = users.find((u) => u.id === studentId);
      setLinks((prev) => [
        ...prev,
        {
          id: data.id,
          guardianId,
          guardianName: guardian?.name ?? "",
          guardianEmail: guardian?.email ?? "",
          studentId,
          studentName: student?.name ?? "",
          studentEmail: student?.email ?? "",
          relationship: "GUARDIAN",
          canViewGrades: true,
          canViewPortfolio: true,
          canCommunicate: true,
        },
      ]);
      setGuardianId("");
      setStudentId("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemove(id: string) {
    const res = await fetch(`/api/admin/guardian-link/${id}`, { method: "DELETE" });
    if (res.ok) setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-medium text-foreground">Add link</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Guardian</span>
            <select
              value={guardianId}
              onChange={(e) => setGuardianId(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm min-w-[200px]"
            >
              <option value="">Select user…</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Student</span>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm min-w-[200px]"
            >
              <option value="">Select user…</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </label>
          <Button onClick={handleAdd} disabled={submitting}>
            {submitting ? "Adding…" : "Add link"}
          </Button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <h2 className="border-b border-border px-4 py-3 font-medium text-foreground">
          Current links ({links.length})
        </h2>
        {links.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">No guardian links yet. Add one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-2 text-left font-medium text-foreground">Guardian</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">Student</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">Permissions</th>
                  <th className="px-4 py-2 w-20" />
                </tr>
              </thead>
              <tbody>
                {links.map((l) => (
                  <tr key={l.id} className="border-b border-border/80 hover:bg-muted/20">
                    <td className="px-4 py-2">
                      <span className="font-medium text-foreground">{l.guardianName}</span>
                      <span className="block text-xs text-muted-foreground">{l.guardianEmail}</span>
                    </td>
                    <td className="px-4 py-2">
                      <span className="font-medium text-foreground">{l.studentName}</span>
                      <span className="block text-xs text-muted-foreground">{l.studentEmail}</span>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {l.canViewGrades && "Grades "}
                      {l.canViewPortfolio && "Portfolio "}
                      {l.canCommunicate && "Contact"}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => handleRemove(l.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
