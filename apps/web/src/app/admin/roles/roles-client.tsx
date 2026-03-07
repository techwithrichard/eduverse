"use client";

import { useState } from "react";
import { PermissionMatrix } from "@/components/rbac/permission-matrix";
import { Button } from "@eduverse/ui";
import type { Role } from "@eduverse/database";
import { PERMISSION_TEMPLATES } from "@/lib/rbac-templates";

interface RolesPageClientProps {
  roles: (Pick<Role, "id" | "name" | "permissions" | "hierarchyLevel">)[];
}

export function RolesPageClient({ roles }: RolesPageClientProps) {
  const [selectedId, setSelectedId] = useState(roles[0]?.id ?? "");
  const [permissions, setPermissions] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [copyFromRoleId, setCopyFromRoleId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createTemplateId, setCreateTemplateId] = useState("");
  const [creating, setCreating] = useState(false);

  const selected = roles.find((r) => r.id === selectedId);
  const otherRoles = roles.filter((r) => r.id !== selectedId);
  const copyFromPermissions = copyFromRoleId
    ? roles.find((r) => r.id === copyFromRoleId)?.permissions
    : undefined;

  async function handleCreateRole() {
    if (!createName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: createName.trim(), templateId: createTemplateId || undefined }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to create role");
        return;
      }
      setCreateOpen(false);
      setCreateName("");
      setCreateTemplateId("");
      window.location.reload();
    } finally {
      setCreating(false);
    }
  }

  async function handleSave() {
    if (!selectedId || !Array.isArray(permissions)) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/roles/permissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roleId: selectedId, permissions }),
      });
      if (!res.ok) throw new Error("Failed to update");
      setPermissions(null);
      window.location.reload();
    } catch {
      alert("Failed to save permissions.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
          Create role from template
        </Button>
      </div>
      {createOpen && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 font-medium text-foreground">Create role from template</h3>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Role name</label>
              <input
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. Teaching Assistant"
                className="w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-muted-foreground">Template</label>
              <select
                value={createTemplateId}
                onChange={(e) => setCreateTemplateId(e.target.value)}
                className="w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">— Select template —</option>
                {PERMISSION_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {t.description.slice(0, 50)}…
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleCreateRole} disabled={creating || !createName.trim()}>
                {creating ? "Creating…" : "Create"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-medium text-foreground">Role:</label>
        <select
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setPermissions(null);
          }}
          className="rounded border border-input bg-background px-3 py-2 text-sm"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} (level {r.hierarchyLevel})
            </option>
          ))}
        </select>
        {permissions !== null && (
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Update permissions"}
          </Button>
        )}
      </div>
      {selected && (
        <PermissionMatrix
          role={{
            id: selected.id,
            name: selected.name,
            permissions: permissions ?? selected.permissions,
          }}
          onChange={(p) => setPermissions(p)}
          readOnly={false}
          otherRoles={otherRoles.map((r) => ({
            id: r.id,
            name: r.name,
            permissions: r.permissions,
          }))}
          onCopyFromRole={(id) => setCopyFromRoleId(id || null)}
          copyFromPermissions={copyFromPermissions}
          onCopyApplied={() => setCopyFromRoleId(null)}
        />
      )}
    </div>
  );
}
