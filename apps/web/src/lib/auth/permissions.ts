/**
 * Permission checking utilities (requirements: checkPermission(user, resource, action, context)).
 */
import type { Permission } from "@/types/auth";

export type PermissionContext = {
  userId?: string;
  resourceId?: string;
  ownerId?: string;
  assignedIds?: string[];
  [key: string]: unknown;
};

/**
 * Merge permissions from all roles: union of actions per resource, most permissive scope.
 * Role permissions are JSON: [{ resource, actions: string[], scope: "all"|"assigned"|"own" }].
 */
export function getEffectivePermissions(rolePermissionsJson: unknown[]): Permission[] {
  const byResource = new Map<string, { actions: Set<string>; scope: string }>();

  for (const p of rolePermissionsJson) {
    const perm = p as { resource?: string; actions?: string[]; scope?: string };
    if (!perm?.resource || !Array.isArray(perm.actions)) continue;
    const scope = perm.scope ?? "none";
    const existing = byResource.get(perm.resource);
    if (!existing) {
      byResource.set(perm.resource, {
        actions: new Set(perm.actions),
        scope,
      });
    } else {
      perm.actions.forEach((a) => existing.actions.add(a));
      if (scope === "all" || (scope === "assigned" && existing.scope !== "all") || (scope === "own" && existing.scope === "none")) {
        existing.scope = scope;
      }
    }
  }

  return Array.from(byResource.entries()).map(([resource, { actions, scope }]) => ({
    resource,
    actions: Array.from(actions),
    scope,
    conditions: undefined,
  }));
}

/** Build a map of resource -> permission for O(1) lookups when checking many resources. */
export function buildPermissionMap(permissions: Permission[]): Map<string, Permission> {
  const map = new Map<string, Permission>();
  for (const p of permissions) map.set(p.resource, p);
  return map;
}

/**
 * Check if user has permission to perform action on resource (requirements Section 6.1 / Prompt 2).
 * For repeated checks, use buildPermissionMap(permissions) then checkPermissionWithMap(map, ...).
 */
export function checkPermission(
  permissions: Permission[],
  resource: string,
  action: string,
  context?: PermissionContext
): boolean {
  const perm = permissions.find((p) => p.resource === resource);
  if (!perm || !perm.actions.includes(action)) return false;

  if (perm.scope === "all") return true;
  if (perm.scope === "own" && context?.ownerId && context.userId === context.ownerId) return true;
  if (perm.scope === "assigned" && context?.userId && context?.assignedIds?.includes(context.userId)) return true;
  if (perm.scope === "none") return false;

  return true;
}

/** O(1) permission check using a prebuilt map (use when checking many resources). */
export function checkPermissionWithMap(
  permMap: Map<string, Permission>,
  resource: string,
  action: string,
  context?: PermissionContext
): boolean {
  const perm = permMap.get(resource);
  if (!perm || !perm.actions.includes(action)) return false;
  if (perm.scope === "all") return true;
  if (perm.scope === "own" && context?.ownerId && context.userId === context.ownerId) return true;
  if (perm.scope === "assigned" && context?.userId && context?.assignedIds?.includes(context.userId)) return true;
  if (perm.scope === "none") return false;
  return true;
}

/**
 * Check if user has any of the given role names (by name, e.g. "School Admin", "Teacher").
 */
export function hasRole(roleNames: string[], required: string | string[]): boolean {
  const set = Array.isArray(required) ? new Set(required) : new Set([required]);
  return roleNames.some((r) => set.has(r));
}
