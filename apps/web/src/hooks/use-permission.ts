"use client";

/**
 * usePermission hook (requirements Prompt 2).
 */
import { useSession } from "next-auth/react";
import { checkPermission as checkPerm, hasRole } from "@/lib/auth/permissions";
import type { PermissionContext } from "@/lib/auth/permissions";

export function usePermission() {
  const { data: session, status } = useSession();
  const user = session?.user;
  const permissions = user?.permissions ?? [];
  const roleNames = user?.roleNames ?? [];

  function can(action: string, resource: string, context?: PermissionContext): boolean {
    if (!user) return false;
    return checkPerm(
      permissions,
      resource,
      action,
      context ? { ...context, userId: user.id } : undefined
    );
  }

  function canAccessAdmin(): boolean {
    return hasRole(roleNames, "School Admin");
  }

  function canAccessTeacher(): boolean {
    return hasRole(roleNames, ["School Admin", "Teacher"]);
  }

  return {
    can,
    canAccessAdmin,
    canAccessTeacher,
    hasRole: (role: string | string[]) => hasRole(roleNames, role),
    permissions,
    roleNames,
    user,
    status,
    isAuthenticated: status === "authenticated",
  };
}
