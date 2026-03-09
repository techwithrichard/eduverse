"use client";

/**
 * Admin shell: collapsible sidebar + header (logo, search, notifications, user menu).
 * Routes: Dashboard, Users, Academic, Competitions, Reports, Settings (requirements 6.1).
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/schools", label: "Schools" },
  { href: "/admin/academic/classes-enrollment", label: "Classes & Enrollment" },
  { href: "/admin/academic/structure", label: "Academic Structure" },
  { href: "/admin/guardians", label: "Guardians" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminShell({
  children,
  userDisplayName,
}: {
  children: ReactNode;
  userDisplayName: string;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay when sidebar open */}
      <div
        className="fixed inset-0 z-20 bg-black/50 lg:hidden"
        aria-hidden
        style={{ visibility: mobileMenuOpen ? "visible" : "hidden", opacity: mobileMenuOpen ? 1 : 0 }}
        onClick={closeMobileMenu}
      />

      {/* Sidebar: overlay on mobile, inline on lg+ */}
      <aside
        className={`admin-shell-sidebar fixed lg:relative inset-y-0 left-0 z-30 flex flex-col border-r border-border bg-card transition-all duration-200 ease-out
          ${mobileMenuOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"}
          ${sidebarOpen ? "lg:w-56" : "lg:w-16"}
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
            href="/admin/dashboard"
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
        <nav className="flex-1 min-h-0 space-y-0.5 overflow-y-auto p-2" aria-label="Admin navigation">
          {NAV.map(({ href, label }) => {
            const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={closeMobileMenu}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${
                  active
                    ? "bg-accent font-medium text-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                } ${!sidebarOpen ? "lg:justify-center lg:px-2" : ""}`}
                title={!sidebarOpen ? label : undefined}
              >
                <NavIcon href={href} />
                <span className={sidebarOpen ? "lg:inline" : "lg:hidden"}>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="shrink-0 border-t border-border p-2 space-y-0.5">
          <Link
            href="/family"
            onClick={closeMobileMenu}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground ${!sidebarOpen ? "lg:justify-center lg:px-2" : ""}`}
          >
            <span aria-hidden>🏠</span>
            <span className={sidebarOpen ? "lg:inline" : "lg:hidden"}>Family portal</span>
          </Link>
          <Link
            href="/"
            onClick={closeMobileMenu}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground ${!sidebarOpen ? "lg:justify-center lg:px-2" : ""}`}
          >
            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className={sidebarOpen ? "lg:inline" : "lg:hidden"}>Back to app</span>
          </Link>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="admin-shell-header sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 sm:gap-4 border-b border-border bg-card px-3 sm:px-4">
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
              {userDisplayName}
              <svg className="h-4 w-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" aria-hidden onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-md border border-border bg-card py-1 shadow-lg">
                  <Link
                    href="/settings"
                    className="block px-3 py-2 text-sm text-foreground hover:bg-accent"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Settings
                  </Link>
                  <SignOutButton className="block w-full text-left px-3 py-2 text-sm text-foreground hover:bg-accent">
                    Sign out
                  </SignOutButton>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 bg-background p-4 text-foreground">{children}</main>
      </div>
    </div>
  );
}

function NavIcon({ href }: { href: string }) {
  const icon = href.includes("dashboard") ? "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" :
    href.includes("users") ? "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" :
    href.includes("roles") ? "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" :
    href.includes("schools") ? "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" :
    href.includes("academic") ? "M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" :
    href.includes("guardians") ? "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" :
    href.includes("competitions") ? "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" :
    href.includes("reports") ? "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" :
    href.includes("integrations") ? "M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" :
    href.includes("compliance") ? "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" :
    "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z";
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
    </svg>
  );
}
