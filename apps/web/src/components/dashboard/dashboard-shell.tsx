"use client";

/**
 * Unified dashboard shell: grouped, collapsible sidebar + header.
 * Top-left "Dashboard" links to /dashboard. Groups: People & Access, Reports, Academic, Institution, System.
 */
import { useState, useMemo, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { getNavGroupsForUser, isActivePath, type ResolvedNavGroup } from "@/lib/dashboard-nav";

const LOGO_HREF = "/dashboard";
const STORAGE_KEY = "eduverse-nav-open-groups";

function getStoredOpenGroups(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as string[];
      return new Set(Array.isArray(arr) ? arr : []);
    }
  } catch {
    // ignore
  }
  return new Set();
}

function setStoredOpenGroups(ids: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore
  }
}

export function DashboardShell({
  children,
  userDisplayName,
  roleNames = [],
}: {
  children: ReactNode;
  userDisplayName: string;
  roleNames?: string[];
}) {
  const pathname = usePathname();
  const navGroups = useMemo(() => getNavGroupsForUser(roleNames), [roleNames]);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  const [openGroups, setOpenGroupsState] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setOpenGroupsState(getStoredOpenGroups());
  }, []);

  const setOpenGroups = (fn: (prev: Set<string>) => Set<string>) => {
    setOpenGroupsState((prev) => {
      const next = fn(prev);
      setStoredOpenGroups(next);
      return next;
    });
  };

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const expandGroup = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      next.add(groupId);
      return next;
    });
  };

  const groupContainsActive = (group: ResolvedNavGroup) =>
    group.children.some((child) => isActivePath(pathname, child.href));

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="flex min-h-screen bg-background">
      <div
        className="fixed inset-0 z-20 bg-black/50 lg:hidden"
        aria-hidden
        style={{
          visibility: mobileMenuOpen ? "visible" : "hidden",
          opacity: mobileMenuOpen ? 1 : 0,
        }}
        onClick={closeMobileMenu}
      />

      <aside
        className={`dashboard-shell-sidebar fixed inset-y-0 left-0 z-30 flex flex-col border-r border-border bg-card transition-all duration-200 ease-out lg:relative
          dark:border-white/10 dark:bg-card
          ${mobileMenuOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"}
          ${sidebarOpen ? "lg:w-60" : "lg:w-14"}
        `}
      >
        <div className="flex h-14 shrink-0 items-center border-b border-border px-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="hidden lg:block rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7M18 19l-7-7 7-7" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            )}
          </button>
          <Link
            href={LOGO_HREF}
            className="ml-2 font-semibold text-foreground"
            onClick={closeMobileMenu}
          >
            <span className={sidebarOpen ? "lg:inline" : "lg:hidden"}>Dashboard</span>
          </Link>
          <button
            type="button"
            className="ml-auto rounded p-1.5 text-muted-foreground hover:bg-accent lg:hidden"
            aria-label="Close menu"
            onClick={closeMobileMenu}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 min-h-0 space-y-1 overflow-y-auto p-2" aria-label="Dashboard navigation">
          {navGroups.map((group) => {
            const hasActive = groupContainsActive(group);
            const isOpen = hasActive || openGroups.has(group.id);
            const showChildren = sidebarOpen ? isOpen : false;

            return (
              <div key={group.id} className="space-y-0.5">
                {sidebarOpen ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
                    aria-expanded={showChildren}
                    aria-controls={`nav-group-${group.id}`}
                  >
                    <span className="text-lg leading-none" aria-hidden>
                      {group.icon}
                    </span>
                    <span className="flex-1 text-left">{group.label}</span>
                    <svg
                      className="h-4 w-4 shrink-0 transition-transform"
                      style={{ transform: showChildren ? "rotate(180deg)" : undefined }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(true);
                      expandGroup(group.id);
                    }}
                    className="flex w-full justify-center rounded-lg p-2.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    title={group.label}
                    aria-label={`Open ${group.label}`}
                  >
                    <span className="text-xl leading-none">{group.icon}</span>
                  </button>
                )}

                <div
                  id={`nav-group-${group.id}`}
                  role="region"
                  aria-label={group.label}
                  className={sidebarOpen && showChildren ? "space-y-0.5 pl-2" : "hidden"}
                >
                  {group.children.map((item) => {
                    const active = isActivePath(pathname, item.href);
                    return (
                      <Link
                        key={`${group.id}-${item.label}-${item.href}`}
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                          active
                            ? "border-l-2 border-primary bg-accent font-medium text-foreground"
                            : "border-l-2 border-transparent text-muted-foreground hover:bg-accent hover:text-foreground"
                        }`}
                      >
                        {item.iconPath && (
                          <svg
                            className="h-4 w-4 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            aria-hidden
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d={item.iconPath}
                            />
                          </svg>
                        )}
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-border space-y-0.5 p-2">
          <SignOutButton
            callbackUrl="/login"
            className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground ${!sidebarOpen ? "lg:justify-center lg:px-2" : ""}`}
          >
            <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2v7a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <span className={sidebarOpen ? "lg:inline" : "lg:hidden"}>Sign out</span>
          </SignOutButton>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="dashboard-shell-header sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 sm:gap-4 border-b border-border bg-card px-3 sm:px-4">
          <button
            type="button"
            className="rounded p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen(true)}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="hidden md:flex flex-1" />
          <div className="hidden md:flex max-w-xs flex-1 items-center">
            <input
              type="search"
              placeholder="Search..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              aria-label="Search"
            />
          </div>
          <ThemeToggle />
          <NotificationBell />
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              <span className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium">
                {userDisplayName.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{userDisplayName}</span>
              <svg
                className="h-4 w-4 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  aria-hidden
                  onClick={() => setUserMenuOpen(false)}
                />
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-md border border-border bg-card py-1 shadow-lg">
                  <Link
                    href={roleNames.includes("School Admin") ? "/admin/settings" : "/settings"}
                    className="block px-3 py-2 text-sm text-foreground hover:bg-accent"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Settings
                  </Link>
                  <SignOutButton
                    callbackUrl="/login"
                    className="block w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent"
                  >
                    Sign out
                  </SignOutButton>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 bg-background p-6 text-foreground">{children}</main>
      </div>
    </div>
  );
}
