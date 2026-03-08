"use client";

/**
 * PermissionMatrix (requirements 5.2 & 7): grid resources × actions, scope (All/Assigned/None),
 * visual diff for unsaved changes, Copy from Role, conflict warnings, optional JSON editor.
 */
import * as React from "react";
import type { Permission } from "@/types/auth";

const RESOURCES = ["users", "classes", "projects", "grades", "settings"] as const;
const ACTIONS = ["create", "read", "update", "delete"] as const;
const SCOPES = ["all", "assigned", "own", "none"] as const;

export interface PermissionMatrixProps {
  role: { id: string; name: string; permissions: unknown };
  onChange?: (permissions: Permission[]) => void;
  readOnly?: boolean;
  /** When set, copy these permissions into the matrix (e.g. from "Copy from Role") */
  copyFromPermissions?: unknown;
  /** Other roles for "Copy from Role" dropdown (id, name, permissions) */
  otherRoles?: { id: string; name: string; permissions: unknown }[];
  onCopyFromRole?: (roleId: string) => void;
  /** Called after permissions are applied from "Copy from Role" so parent can clear selection */
  onCopyApplied?: () => void;
}

function parsePermissions(permissions: unknown): Permission[] {
  if (!Array.isArray(permissions)) return [];
  return permissions
    .filter(
      (p): p is { resource: string; actions: string[]; scope: string } =>
        p != null && typeof p === "object" && "resource" in p && "actions" in p
    )
    .map((p) => ({ resource: p.resource, actions: p.actions, scope: p.scope ?? "none", conditions: undefined }));
}

function permissionsToMap(permissions: Permission[]): Map<string, Map<string, string>> {
  const map = new Map<string, Map<string, string>>();
  for (const p of permissions) {
    const actionMap = new Map<string, string>();
    for (const a of p.actions) actionMap.set(a, p.scope);
    map.set(p.resource, actionMap);
  }
  return map;
}

function scopeRank(s: string): number {
  if (s === "all") return 3;
  if (s === "assigned") return 2;
  if (s === "own") return 1;
  return 0;
}

function mapToPermissions(map: Map<string, Map<string, string>>): Permission[] {
  const out: Permission[] = [];
  for (const resource of RESOURCES) {
    const actionMap = map.get(resource);
    const actions: string[] = [];
    let scope = "none";
    for (const action of ACTIONS) {
      const s = actionMap?.get(action) ?? "none";
      if (s !== "none") {
        actions.push(action);
        if (scopeRank(s) > scopeRank(scope)) scope = s;
      }
    }
    if (actions.length) out.push({ resource, actions, scope, conditions: undefined });
  }
  return out;
}

/** Detect conflicts: e.g. has delete but not read */
function getConflictWarnings(map: Map<string, Map<string, string>>): string[] {
  const warnings: string[] = [];
  for (const resource of RESOURCES) {
    const actionMap = map.get(resource);
    const hasDelete = (actionMap?.get("delete") ?? "none") !== "none";
    const hasRead = (actionMap?.get("read") ?? "none") !== "none";
    if (hasDelete && !hasRead) {
      warnings.push(`${resource}: can delete but not read — consider adding Read`);
    }
  }
  return warnings;
}

function mapsEqual(
  a: Map<string, Map<string, string>>,
  b: Map<string, Map<string, string>>
): boolean {
  if (a.size !== b.size) return false;
  for (const resource of RESOURCES) {
    const am = a.get(resource);
    const bm = b.get(resource);
    if (!am && !bm) continue;
    if (!am || !bm) return false;
    if (am.size !== bm.size) return false;
    for (const action of ACTIONS) {
      if ((am.get(action) ?? "none") !== (bm.get(action) ?? "none")) return false;
    }
  }
  return true;
}

export function PermissionMatrix({
  role,
  onChange,
  readOnly = false,
  copyFromPermissions,
  otherRoles = [],
  onCopyFromRole,
  onCopyApplied,
}: PermissionMatrixProps) {
  const initial = parsePermissions(role.permissions);
  const initialMapRef = React.useRef(permissionsToMap(initial));
  const [state, setState] = React.useState(() => permissionsToMap(initial));
  const [jsonMode, setJsonMode] = React.useState(false);
  const [jsonText, setJsonText] = React.useState("");

  React.useEffect(() => {
    initialMapRef.current = permissionsToMap(initial);
    setState(permissionsToMap(initial));
  }, [role.id, JSON.stringify(initial)]);

  React.useEffect(() => {
    if (copyFromPermissions != null) {
      const parsed = parsePermissions(copyFromPermissions);
      const next = permissionsToMap(parsed);
      setState(next);
      onChange?.(mapToPermissions(next));
      onCopyApplied?.();
    }
  }, [copyFromPermissions, onChange, onCopyApplied]);

  const handleChange = (resource: string, action: string, scope: string) => {
    if (readOnly) return;
    setState((prev) => {
      const next = new Map(prev);
      const actionMap = new Map(next.get(resource) ?? []);
      if (scope === "none") actionMap.delete(action);
      else actionMap.set(action, scope);
      next.set(resource, actionMap);
      onChange?.(mapToPermissions(next));
      return next;
    });
  };

  const getScope = (resource: string, action: string) =>
    state.get(resource)?.get(action) ?? "none";

  const initialMap = initialMapRef.current;
  const hasChanges = !mapsEqual(state, initialMap);
  const warnings = getConflictWarnings(state);

  const MAX_JSON_LENGTH = 50_000;
  const applyJson = () => {
    try {
      if (jsonText.length > MAX_JSON_LENGTH) {
        alert("JSON is too long. Use the grid editor for large permission sets.");
        return;
      }
      const parsed = JSON.parse(jsonText) as unknown;
      const perms = parsePermissions(parsed);
      const next = permissionsToMap(perms);
      setState(next);
      onChange?.(mapToPermissions(next));
      setJsonMode(false);
    } catch {
      alert("Invalid JSON. Check syntax and try again.");
    }
  };

  if (jsonMode) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">JSON editor (advanced)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={applyJson}
              className="rounded bg-primary px-3 py-1.5 text-sm text-white hover:bg-primary/90"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => {
                setJsonText(JSON.stringify(mapToPermissions(state), null, 2));
                setJsonMode(false);
              }}
              className="rounded border border-border px-3 py-1.5 text-sm hover:bg-accent"
            >
              Cancel
            </button>
          </div>
        </div>
        <textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          className="h-64 w-full rounded border border-input bg-background p-2 font-mono text-sm"
          placeholder='[{"resource":"users","actions":["read","update"],"scope":"assigned"}]'
          spellCheck={false}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {otherRoles.length > 0 && onCopyFromRole && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">Copy from Role:</label>
            <select
              defaultValue=""
              onChange={(e) => {
                const id = e.target.value;
                if (id) onCopyFromRole(id);
                e.target.value = "";
              }}
              className="rounded border border-input bg-background px-2 py-1 text-sm"
            >
              <option value="">— Select role —</option>
              {otherRoles.filter((r) => r.id !== role.id).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setJsonText(JSON.stringify(mapToPermissions(state), null, 2));
            setJsonMode(true);
          }}
          className="text-sm text-muted-foreground underline hover:text-foreground"
        >
          Advanced: JSON editor
        </button>
        {hasChanges && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
            Unsaved changes
          </span>
        )}
      </div>

      {warnings.length > 0 && (
        <div className="rounded border border-amber-200 bg-amber-50 p-2 text-sm dark:border-amber-800 dark:bg-amber-950/30">
          <p className="font-medium text-amber-800 dark:text-amber-200">Conflict warnings:</p>
          <ul className="mt-1 list-inside list-disc text-amber-700 dark:text-amber-300">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="overflow-x-auto rounded border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-2 text-left font-medium text-foreground">Resource</th>
              {ACTIONS.map((a) => (
                <th key={a} className="p-2 capitalize text-foreground">
                  {a}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {RESOURCES.map((resource) => (
              <tr key={resource} className="border-b border-border">
                <td className="p-2 font-medium capitalize text-foreground">{resource}</td>
                {ACTIONS.map((action) => {
                  const scope = getScope(resource, action);
                  const isChanged =
                    (initialMap.get(resource)?.get(action) ?? "none") !== scope;
                  return (
                    <td
                      key={action}
                      className={`p-2 ${isChanged ? "bg-primary/10" : ""}`}
                      title={isChanged ? "Changed (unsaved)" : undefined}
                    >
                      <select
                        value={scope}
                        onChange={(e) => handleChange(resource, action, e.target.value)}
                        disabled={readOnly}
                        className={`w-full rounded border px-2 py-1 text-xs ${
                          isChanged
                            ? "border-primary bg-background"
                            : "border-input bg-background"
                        }`}
                      >
                        {SCOPES.map((s) => (
                          <option key={s} value={s}>
                            {s === "all"
                              ? "All"
                              : s === "assigned"
                                ? "Assigned"
                                : s === "own"
                                  ? "Own"
                                  : "None"}
                          </option>
                        ))}
                      </select>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
