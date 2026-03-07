"use client";

import { useState } from "react";
import { PermissionMatrix } from "@/components/rbac/permission-matrix";
import { Button } from "@eduverse/ui";
import type { Role } from "@eduverse/database";

interface RolesPageClientProps {
  roles: (Pick<Role, "id" | "name" | "permissions" | "hierarchyLevel">)[];
}

export function RolesPageClient({ roles }: RolesPageClientProps) {
  const [selectedId, setSelectedId] = useState(roles[0]?.id ?? "");
  const [permissions, setPermissions] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const [copyFromRoleId, setCopyFromRoleId] = useState<string | null>(null);

  const selected = roles.find((r) => r.id === selectedId);
  const otherRoles = roles.filter((r) => r.id !== selectedId);
  const copyFromPermissions = copyFromRoleId
    ? roles.find((r) => r.id === copyFromRoleId)?.permissions
    : undefined;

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
