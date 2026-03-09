"use client";

/**
 * Users page client: filters (role, status, search debounced 300ms), cursor pagination, sort,
 * table with row selection, bulk actions, Add User stepper, Edit drawer (requirements 6.3).
 */
import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@eduverse/ui";
import { UsersTable } from "./users-table";
import { AddUserStepper } from "./add-user-stepper";
import { EditUserDrawer } from "./edit-user-drawer";
import type { UserListItem } from "./types";
import type { Role } from "@eduverse/database";

const LIMIT = 50;

export function UsersPageClient({
  roles,
  sectionsForSelect,
  branches = [],
}: {
  roles: Role[];
  sectionsForSelect: { id: string; name: string; gradeLevel: { name: string } }[];
  branches?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [searchDebounced, setSearchDebounced] = useState(searchParams.get("search") ?? "");
  const [roleFilter, setRoleFilter] = useState(searchParams.get("role") ?? "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [branchFilter, setBranchFilter] = useState(searchParams.get("branchId") ?? "");
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") ?? "email");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">((searchParams.get("sortOrder") as "asc" | "desc") ?? "asc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddUser, setShowAddUser] = useState(false);
  const [addUserPresetRole, setAddUserPresetRole] = useState<"Teacher" | "Student" | null>(null);
  const [editUser, setEditUser] = useState<UserListItem | null>(null);
  const [bulkAction, setBulkAction] = useState<"export" | "message" | "role" | "deactivate" | null>(null);

  // Debounce search 300ms
  useEffect(() => {
    const t = setTimeout(() => setSearchDebounced(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsers = useCallback(
    async (cursor?: string | null) => {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("limit", String(LIMIT));
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
      if (cursor) params.set("cursor", cursor);
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (branchFilter) params.set("branchId", branchFilter);
      if (searchDebounced) params.set("search", searchDebounced);
      const res = await fetch(`/api/admin/users?${params}`);
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (cursor) setUsers((prev) => [...prev, ...data.nodes]);
      else setUsers(data.nodes);
      setNextCursor(data.nextCursor);
      setTotalCount(data.totalCount);
      setLoading(false);
    },
    [sortBy, sortOrder, roleFilter, statusFilter, branchFilter, searchDebounced]
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Open Add User modal with role preset when arriving from dashboard (e.g. /admin/users?addUser=Teacher)
  useEffect(() => {
    const preset = searchParams.get("addUser");
    if (preset === "Teacher" || preset === "Student") {
      setShowAddUser(true);
      setAddUserPresetRole(preset);
    }
  }, [searchParams]);

  useEffect(() => {
    const q = new URLSearchParams();
    if (searchDebounced) q.set("search", searchDebounced);
    if (roleFilter) q.set("role", roleFilter);
    if (statusFilter) q.set("status", statusFilter);
    if (branchFilter) q.set("branchId", branchFilter);
    if (sortBy !== "email") q.set("sortBy", sortBy);
    if (sortOrder !== "asc") q.set("sortOrder", sortOrder);
    router.replace(`/admin/users${q.toString() ? `?${q}` : ""}`, { scroll: false });
  }, [searchDebounced, roleFilter, statusFilter, branchFilter, sortBy, sortOrder, router]);

  const loadMore = () => {
    if (nextCursor && !loading) fetchUsers(nextCursor);
  };

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortOrder("asc");
    }
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size >= users.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(users.map((u) => u.id)));
  };

  const handleBulkExport = () => {
    const headers = ["Name", "Email", "Status", "Roles", "Classes"];
    const rows = users
      .filter((u) => selectedIds.has(u.id))
      .map((u) => {
        const p = u.profile as { firstName?: string; lastName?: string };
        const name = [p?.firstName, p?.lastName].filter(Boolean).join(" ") || "—";
        const roles = u.userRoles.map((ur) => ur.role.name).join(", ");
        return [name, u.email, u.status, roles, u.classesCount].join(",");
      });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "users.csv";
    a.click();
    URL.revokeObjectURL(url);
    setSelectedIds(new Set());
    setBulkAction(null);
  };

  const handleBulkDeactivate = async () => {
    if (!confirm(`Deactivate ${selectedIds.size} user(s)? They will be archived.`)) return;
    const res = await fetch("/api/admin/users/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "deactivate", userIds: [...selectedIds] }),
    });
    if (res.ok) {
      setSelectedIds(new Set());
      setBulkAction(null);
      fetchUsers();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Users</h1>
          <p className="text-sm text-muted-foreground">Manage users, roles, and class assignments.</p>
        </div>
        <Button onClick={() => setShowAddUser(true)}>Add User</Button>
      </div>

      {/* Filters: role, status, search (debounced 300ms) */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search by email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-56 rounded border border-input bg-background px-3 py-2 text-sm"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        {branches.length > 0 && (
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded border border-border bg-muted/50 p-3">
          <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
          <Button variant="outline" size="sm" onClick={handleBulkExport}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => setBulkAction("message")}>
            Send Message
          </Button>
          <Button variant="outline" size="sm" onClick={() => setBulkAction("role")}>
            Change Role
          </Button>
          <Button variant="destructive" size="sm" onClick={handleBulkDeactivate}>
            Deactivate
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
            Clear
          </Button>
        </div>
      )}

      <UsersTable
        users={users}
        roles={roles}
        loading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={toggleSort}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelectAll}
        onToggleRow={toggleSelection}
        onEdit={setEditUser}
        onRoleChange={() => fetchUsers()}
      />

      {nextCursor && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            Load more
          </Button>
        </div>
      )}
      <p className="text-sm text-muted-foreground">Total: {totalCount} user(s)</p>

      {showAddUser && (
        <AddUserStepper
          roles={roles}
          sections={sectionsForSelect}
          onClose={() => {
            setShowAddUser(false);
            setAddUserPresetRole(null);
          }}
          onSuccess={() => {
            setShowAddUser(false);
            setAddUserPresetRole(null);
            fetchUsers();
          }}
          onUserCreated={fetchUsers}
          initialRoleNames={addUserPresetRole ? [addUserPresetRole] : undefined}
        />
      )}
      {editUser && (
        <EditUserDrawer
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={() => {
            setEditUser(null);
            fetchUsers();
          }}
        />
      )}
    </div>
  );
}
