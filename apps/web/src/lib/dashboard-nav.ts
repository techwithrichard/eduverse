/**
 * Role-based dashboard navigation with grouped, collapsible sections.
 * Groups: People & Access, Academic, Institution, Reports, System. Dashboard is the top nav link.
 * All hrefs and role resolution preserved; no API changes.
 */

export type UserRoleFlag = "admin" | "teacher" | "student" | "family";

export type NavItem = {
  href: string;
  label: string;
  roles: UserRoleFlag[];
  iconPath?: string;
  hrefByRole?: Partial<Record<UserRoleFlag, string>>;
};

export type NavGroup = {
  id: string;
  label: string;
  /** Emoji or short label for collapsed sidebar */
  icon: string;
  items: NavItem[];
};

const ROLE_PRIORITY: UserRoleFlag[] = ["admin", "teacher", "student", "family"];

function resolveHref(item: NavItem, flags: Set<UserRoleFlag>): string {
  if (item.hrefByRole) {
    for (const r of ROLE_PRIORITY) {
      if (flags.has(r) && item.hrefByRole[r]) return item.hrefByRole[r]!;
    }
  }
  return item.href;
}

/** All nav items (by group). Single source of truth for hrefs and roles. Dashboard is the top nav link, not in a group. */
const NAV_GROUPS: NavGroup[] = [
  {
    id: "people",
    label: "People & Access",
    icon: "👥",
    items: [
      { href: "/admin/users", label: "Users", roles: ["admin"], iconPath: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" },
      { href: "/admin/guardians", label: "Guardians", roles: ["admin"], iconPath: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
      { href: "/admin/roles", label: "Roles & Permissions", roles: ["admin"], iconPath: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" },
    ],
  },
  {
    id: "academic",
    label: "Academic Management",
    icon: "🏫",
    items: [
      { href: "/admin/academic/structure", label: "Classes & Enrollment", roles: ["admin"], iconPath: "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" },
      { href: "/learn/assignments", label: "Assignments & Grading", roles: ["teacher", "student"], hrefByRole: { teacher: "/teacher/assignments" }, iconPath: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
      { href: "/learn", label: "Projects", roles: ["student"], iconPath: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012 2v6m-6 4h2m-4 0h2m-4 0h2" },
      { href: "/competitions", label: "Competitions & Events", roles: ["admin", "student"], hrefByRole: { admin: "/admin/competitions" }, iconPath: "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" },
    ],
  },
  {
    id: "institution",
    label: "Institution",
    icon: "🏢",
    items: [
      { href: "/admin/schools", label: "Schools", roles: ["admin"], iconPath: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" },
      { href: "/admin/academic/structure", label: "Academic Calendar", roles: ["admin"], iconPath: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" },
      { href: "/admin/settings", label: "Communications", roles: ["admin"], iconPath: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "📊",
    items: [
      { href: "/admin/reports", label: "Analytics & Reports", roles: ["admin"], iconPath: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" },
    ],
  },
  {
    id: "system",
    label: "System",
    icon: "⚙️",
    items: [
      { href: "/settings", label: "Admin Settings", roles: ["admin"], hrefByRole: { admin: "/admin/settings" }, iconPath: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
      { href: "/settings", label: "Settings", roles: ["teacher", "student", "family"], iconPath: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
      { href: "/family", label: "Family", roles: ["family"], iconPath: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
      { href: "/settings", label: "Help & Support", roles: ["admin", "teacher", "student", "family"], iconPath: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
    ],
  },
];

/** Derive role flags from role names (e.g. from session). */
export function getRoleFlags(roleNames: string[]): Set<UserRoleFlag> {
  const set = new Set<UserRoleFlag>();
  if (roleNames.includes("School Admin")) set.add("admin");
  if (roleNames.includes("School Admin") || roleNames.includes("Teacher")) set.add("teacher");
  if (roleNames.includes("Student") || roleNames.includes("School Admin") || roleNames.includes("Teacher")) set.add("student");
  set.add("family");
  return set;
}

/** Resolved child item: href resolved by role. */
export type ResolvedNavItem = { href: string; label: string; iconPath?: string };

/** Resolved group: only visible children, hrefs resolved. */
export type ResolvedNavGroup = {
  id: string;
  label: string;
  icon: string;
  children: ResolvedNavItem[];
};

/** Get grouped nav for the user: only groups with at least one visible child, hrefs resolved. */
export function getNavGroupsForUser(roleNames: string[]): ResolvedNavGroup[] {
  const flags = getRoleFlags(roleNames);
  return NAV_GROUPS.map((group) => {
    const children: ResolvedNavItem[] = group.items
      .filter((item) => item.roles.some((r) => flags.has(r)))
      .map((item) => ({
        href: resolveHref(item, flags),
        label: item.label,
        iconPath: item.iconPath,
      }));
    return { id: group.id, label: group.label, icon: group.icon, children };
  }).filter((g) => g.children.length > 0);
}

/** Flat list of all resolved items (for consumers that need a simple list). */
export function getNavItemsForUser(roleNames: string[]): ResolvedNavItem[] {
  const groups = getNavGroupsForUser(roleNames);
  return groups.flatMap((g) => g.children);
}

/** Default dashboard path for role (for post-login redirect). */
export function getDefaultDashboardPath(roleNames: string[]): string {
  if (roleNames.includes("School Admin")) return "/admin/dashboard";
  if (roleNames.includes("Teacher")) return "/teacher/assignments";
  if (roleNames.includes("Student")) return "/learn";
  return "/family";
}

export function isActivePath(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/admin/dashboard") return pathname === "/admin/dashboard";
  if (href === "/learn") return pathname === "/learn" || (pathname.startsWith("/learn/") && !pathname.startsWith("/learn/assignments"));
  return pathname.startsWith(href + "/") || pathname.startsWith(href + "?");
}
