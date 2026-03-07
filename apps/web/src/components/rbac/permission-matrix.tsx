"use client";

/**
 * PermissionMatrix (requirements Section 5.2): grid of resources x actions with scope selector.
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
}

function parsePermissions(permissions: unknown): Permission[] {
  if (!Array.isArray(permissions)) return [];
  return permissions
    .filter((p): p is { resource: string; actions: string[]; scope: string } => p && typeof p === "object" && "resource" in p && "actions" in p)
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

export function PermissionMatrix({ role, onChange, readOnly = false }: PermissionMatrixProps) {
  const initial = parsePermissions(role.permissions);
  const [state, setState] = React.useState(() => permissionsToMap(initial));

  React.useEffect(() => {
    setState(permissionsToMap(initial));
  }, [role.id, JSON.stringify(initial)]);

  const handleChange = (resource: string, action: string, scope: string) => {
    if (readOnly) return;
    setState((prev) => {
      const next = new Map(prev);
      const actionMap = new Map(next.get(resource) ?? []);
      if (scope === "none") actionMap.delete(action);
      else actionMap.set(action, scope);
      next.set(resource, actionMap);
      const perms = mapToPermissions(next);
      onChange?.(perms);
      return next;
    });
  };

  const getScope = (resource: string, action: string) => state.get(resource)?.get(action) ?? "none";

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="p-2 text-left font-medium text-foreground">Resource</th>
            {ACTIONS.map((a) => (
              <th key={a} className="p-2 capitalize text-foreground">{a}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {RESOURCES.map((resource) => (
            <tr key={resource} className="border-b border-border">
              <td className="p-2 font-medium capitalize text-foreground">{resource}</td>
              {ACTIONS.map((action) => (
                <td key={action} className="p-2">
                  <select
                    value={getScope(resource, action)}
                    onChange={(e) => handleChange(resource, action, e.target.value)}
                    disabled={readOnly}
                    className="rounded border border-input bg-background px-2 py-1 text-xs"
                  >
                    {SCOPES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
