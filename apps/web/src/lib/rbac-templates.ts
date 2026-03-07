/**
 * Permission templates for advanced RBAC (Phase 4).
 * Use when creating a new role from a preset.
 */
import type { Permission } from "@/types/auth";

export const PERMISSION_TEMPLATES: {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
}[] = [
  {
    id: "school_admin",
    name: "School Admin",
    description: "Full access to users, classes, settings; manage grades and projects.",
    permissions: [
      { resource: "users", actions: ["create", "read", "update", "delete"], scope: "all" },
      { resource: "classes", actions: ["create", "read", "update", "delete"], scope: "all" },
      { resource: "projects", actions: ["read", "update"], scope: "all" },
      { resource: "grades", actions: ["create", "read", "update", "delete"], scope: "all" },
      { resource: "settings", actions: ["create", "read", "update", "delete"], scope: "all" },
    ],
  },
  {
    id: "teacher",
    name: "Teacher",
    description: "Manage assigned classes, grades, and view projects.",
    permissions: [
      { resource: "users", actions: ["read"], scope: "assigned" },
      { resource: "classes", actions: ["read", "update"], scope: "assigned" },
      { resource: "projects", actions: ["read"], scope: "assigned" },
      { resource: "grades", actions: ["create", "read", "update"], scope: "assigned" },
      { resource: "settings", actions: ["read"], scope: "none" },
    ],
  },
  {
    id: "student",
    name: "Student",
    description: "Own projects and view own grades.",
    permissions: [
      { resource: "users", actions: ["read"], scope: "own" },
      { resource: "classes", actions: ["read"], scope: "assigned" },
      { resource: "projects", actions: ["create", "read", "update", "delete"], scope: "own" },
      { resource: "grades", actions: ["read"], scope: "own" },
      { resource: "settings", actions: ["read", "update"], scope: "own" },
    ],
  },
  {
    id: "guardian",
    name: "Guardian",
    description: "View linked students' progress (read-only).",
    permissions: [
      { resource: "users", actions: ["read"], scope: "own" },
      { resource: "classes", actions: ["read"], scope: "assigned" },
      { resource: "projects", actions: ["read"], scope: "assigned" },
      { resource: "grades", actions: ["read"], scope: "assigned" },
      { resource: "settings", actions: ["read", "update"], scope: "own" },
    ],
  },
  {
    id: "custom",
    name: "Custom (empty)",
    description: "Start with no permissions; configure manually.",
    permissions: [],
  },
];

export function getTemplateById(id: string): typeof PERMISSION_TEMPLATES[0] | undefined {
  return PERMISSION_TEMPLATES.find((t) => t.id === id);
}
