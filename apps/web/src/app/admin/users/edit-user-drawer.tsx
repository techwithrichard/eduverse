"use client";

/**
 * Edit user drawer: View Profile, Impersonate, Reset Password, Deactivate (requirements 6.3).
 */
import { useState } from "react";
import { Button } from "@eduverse/ui";
import type { UserListItem } from "./types";

export function EditUserDrawer({
  user,
  onClose,
  onSaved,
}: {
  user: UserListItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [firstName, setFirstName] = useState((user.profile as { firstName?: string })?.firstName ?? "");
  const [lastName, setLastName] = useState((user.profile as { lastName?: string })?.lastName ?? "");
  const [phone, setPhone] = useState((user.profile as { phone?: string })?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: { firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim() || undefined },
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update");
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirm("Deactivate this user? They will be archived.")) return;
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deactivate: true }),
    });
    if (res.ok) onSaved();
    else setError("Failed to deactivate");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div
        className="w-full max-w-md bg-card shadow-xl sm:max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-full flex-col border-l border-border">
          <div className="flex items-center justify-between border-b border-border p-4">
            <h2 className="text-lg font-semibold text-foreground">Edit User</h2>
            <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
              ×
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground">First Name</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Last Name</label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Email</label>
              <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Status</label>
              <p className="mt-1 text-sm capitalize text-muted-foreground">{user.status.toLowerCase()}</p>
            </div>
            <hr className="border-border" />
            <p className="text-sm font-medium text-foreground">Actions</p>
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="justify-start">
                View Profile
              </Button>
              <Button variant="outline" size="sm" className="justify-start">
                Impersonate
              </Button>
              <Button variant="outline" size="sm" className="justify-start">
                Reset Password
              </Button>
              <Button variant="destructive" size="sm" className="justify-start" onClick={handleDeactivate}>
                Deactivate
              </Button>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
          <div className="border-t border-border p-4 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
