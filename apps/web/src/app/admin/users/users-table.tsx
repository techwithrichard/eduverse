"use client";

/**
 * Data table: Avatar+Name, Email, Role badges, Classes count, Status, Last active, Actions (requirements 6.3).
 */
import { useState } from "react";
import { Button } from "@eduverse/ui";
import type { UserListItem } from "./types";
import type { Role } from "@eduverse/database";

function profile(u: UserListItem) {
  const p = u.profile as { firstName?: string; lastName?: string };
  return [p?.firstName, p?.lastName].filter(Boolean).join(" ") || "—";
}
function primaryRole(u: UserListItem) {
  return u.userRoles[0]?.role;
}

export function UsersTable({
  users,
  roles,
  loading,
  sortBy,
  sortOrder,
  onSort,
  selectedIds,
  onToggleSelect,
  onToggleRow,
  onEdit,
  onRoleChange,
}: {
  users: UserListItem[];
  roles: Role[];
  loading: boolean;
  sortBy: string;
  sortOrder: "asc" | "desc";
  onSort: (col: string) => void;
  selectedIds: Set<string>;
  onToggleSelect: () => void;
  onToggleRow: (id: string) => void;
  onEdit: (u: UserListItem) => void;
  onRoleChange: () => void;
}) {
  const [updating, setUpdating] = useState<string | null>(null);

  async function handleRoleChange(userId: string, roleId: string) {
    setUpdating(userId);
    try {
      const res = await fetch("/api/admin/users/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, roleId }),
      });
      if (!res.ok) throw new Error("Failed");
      onRoleChange();
    } catch {
      alert("Failed to update role.");
    } finally {
      setUpdating(null);
    }
  }

  const Th = ({ id, label }: { id: string; label: string }) => (
    <th className="p-3 text-left font-medium text-foreground">
      <button
        type="button"
        onClick={() => onSort(id)}
        className="hover:underline"
      >
        {label} {sortBy === id ? (sortOrder === "asc" ? "↑" : "↓") : ""}
      </button>
    </th>
  );

  return (
    <div className="overflow-x-auto rounded border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="w-10 p-3">
              <input
                type="checkbox"
                checked={users.length > 0 && selectedIds.size === users.length}
                onChange={onToggleSelect}
                className="rounded border-input"
              />
            </th>
            <Th id="name" label="Name" />
            <th className="p-3 text-left font-medium text-foreground">Email</th>
            <th className="p-3 text-left font-medium text-foreground">Role</th>
            <th className="p-3 text-left font-medium text-foreground">Classes</th>
            <Th id="status" label="Status" />
            <Th id="lastLoginAt" label="Last active" />
            <th className="p-3 text-left font-medium text-foreground">Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading && users.length === 0 ? (
            <tr>
              <td colSpan={8} className="p-8 text-center text-muted-foreground">
                Loading…
              </td>
            </tr>
          ) : (
            users.map((user) => (
              <tr key={user.id} className="border-t border-border hover:bg-muted/30">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(user.id)}
                    onChange={() => onToggleRow(user.id)}
                    className="rounded border-input"
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-sm font-medium text-primary">
                      {profile(user).slice(0, 1).toUpperCase() || "?"}
                    </span>
                    <span className="font-medium text-foreground">{profile(user)}</span>
                  </div>
                </td>
                <td className="p-3 text-muted-foreground">{user.email}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {user.userRoles.map((ur) => (
                      <span
                        key={ur.id}
                        className="rounded bg-muted px-2 py-0.5 text-xs text-foreground"
                      >
                        {ur.role.name}
                      </span>
                    ))}
                  </div>
                  <select
                    value={primaryRole(user)?.id ?? ""}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    disabled={updating === user.id}
                    className="mt-1 rounded border border-input bg-background px-2 py-1 text-xs"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3 text-muted-foreground">{user.classesCount}</td>
                <td className="p-3">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      user.status === "ACTIVE"
                        ? "bg-green-500"
                        : user.status === "PENDING"
                          ? "bg-amber-500"
                          : "bg-muted-foreground"
                    }`}
                    title={user.status}
                  />
                  <span className="ml-1 capitalize">{user.status.toLowerCase()}</span>
                </td>
                <td className="p-3 text-muted-foreground">
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleDateString()
                    : "—"}
                </td>
                <td className="p-3">
                  <ActionsMenu user={user} onEdit={onEdit} onDeactivate={onRoleChange} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function ActionsMenu({
  user,
  onEdit,
  onDeactivate,
}: {
  user: UserListItem;
  onEdit: (u: UserListItem) => void;
  onDeactivate: () => void;
}) {
  const [open, setOpen] = useState(false);

  async function handleDeactivate() {
    setOpen(false);
    if (!confirm("Deactivate this user? They will be archived.")) return;
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deactivate: true }),
    });
    if (res.ok) onDeactivate();
    else alert("Failed to deactivate");
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        ⋮
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded border border-border bg-card py-1 shadow-lg">
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
              onClick={() => {
                onEdit(user);
                setOpen(false);
              }}
            >
              Edit (drawer)
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
              onClick={() => setOpen(false)}
            >
              View Profile
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
              onClick={() => setOpen(false)}
            >
              Impersonate
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-accent"
              onClick={() => setOpen(false)}
            >
              Reset Password
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-accent"
              onClick={handleDeactivate}
            >
              Deactivate
            </button>
          </div>
        </>
      )}
    </div>
  );
}
