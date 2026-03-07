"use client";

/**
 * UserTable with role assignment dropdown (requirements Prompt 2).
 */
import { useState } from "react";
import type { User, UserRole, Role } from "@eduverse/database";

type UserWithRoles = User & {
  userRoles: (UserRole & { role: Role })[];
};

interface UserTableProps {
  users: UserWithRoles[];
  roles: Role[];
}

export function UserTable({ users, roles }: UserTableProps) {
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
      window.location.reload();
    } catch {
      alert("Failed to update role.");
    } finally {
      setUpdating(null);
    }
  }

  const profile = (u: User) => (u.profile as { firstName?: string; lastName?: string }) ?? {};
  const primaryRole = (u: UserWithRoles) => u.userRoles[0]?.role;

  return (
    <div className="overflow-x-auto rounded border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="p-3 text-left font-medium text-foreground">Name</th>
            <th className="p-3 text-left font-medium text-foreground">Email</th>
            <th className="p-3 text-left font-medium text-foreground">Status</th>
            <th className="p-3 text-left font-medium text-foreground">Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-t border-border">
              <td className="p-3">
                {[profile(user).firstName, profile(user).lastName].filter(Boolean).join(" ") || "—"}
              </td>
              <td className="p-3 text-muted-foreground">{user.email}</td>
              <td className="p-3">
                <span className="capitalize">{user.status.toLowerCase()}</span>
              </td>
              <td className="p-3">
                <select
                  value={primaryRole(user)?.id ?? ""}
                  onChange={(e) => handleRoleChange(user.id, e.target.value)}
                  disabled={updating === user.id}
                  className="rounded border border-input bg-background px-2 py-1 text-xs"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
