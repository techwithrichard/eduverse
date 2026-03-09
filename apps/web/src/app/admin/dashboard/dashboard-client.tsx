"use client";

/**
 * Dashboard: stat cards with semantic colors, quick actions, activity feed, alerts.
 * UI: typographic hierarchy, elevated cards, empty states, actionable alerts.
 */
import { useState } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

interface Stats {
  studentCount: number;
  teacherCount: number;
  classCount: number;
  pendingCount: number;
}

interface ActivityItem {
  id: string;
  action: string;
  resource: string;
  createdAt: string;
}

const STAT_CARDS = [
  {
    label: "Students",
    valueKey: "studentCount" as const,
    href: "/admin/users?role=Student",
    trend: "+12%",
    icon: "👤",
    tint: "blue",
    subtext: "Enrolled learners",
  },
  {
    label: "Teachers",
    valueKey: "teacherCount" as const,
    href: "/admin/users?role=Teacher",
    trend: "+5%",
    icon: "🎓",
    tint: "purple",
    subtext: "Teaching staff",
  },
  {
    label: "Classes",
    valueKey: "classCount" as const,
    href: "/admin/academic/structure",
    trend: "+8%",
    icon: "🏫",
    tint: "emerald",
    subtext: "Active sections",
  },
  {
    label: "Pending",
    valueKey: "pendingCount" as const,
    href: "/admin/users?status=PENDING",
    trend: "",
    icon: "⚠️",
    tint: "amber",
    subtext: "Awaiting verification",
  },
] as const;

const TINT_CLASSES = {
  blue: "from-blue-500/10 to-blue-600/5 dark:from-blue-500/15 dark:to-blue-600/5 border-blue-500/20 hover:border-blue-500/30 hover:shadow-blue-500/5",
  purple: "from-violet-500/10 to-violet-600/5 dark:from-violet-500/15 dark:to-violet-600/5 border-violet-500/20 hover:border-violet-500/30 hover:shadow-violet-500/5",
  emerald: "from-emerald-500/10 to-emerald-600/5 dark:from-emerald-500/15 dark:to-emerald-600/5 border-emerald-500/20 hover:border-emerald-500/30 hover:shadow-emerald-500/5",
  amber: "from-amber-500/10 to-amber-600/5 dark:from-amber-500/15 dark:to-amber-600/5 border-amber-500/25 hover:border-amber-500/40 hover:shadow-amber-500/10",
} as const;

export function DashboardClient({
  stats,
  activityItems,
}: {
  stats: Stats;
  activityItems: ActivityItem[];
}) {
  const [loading] = useState(false);
  const [activityFilter, setActivityFilter] = useState<string>("all");
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [showSendNotice, setShowSendNotice] = useState(false);

  const filteredActivity = activityItems.filter(
    (a) => activityFilter === "all" || a.resource === activityFilter
  ).slice(0, 20);

  return (
    <div className="space-y-8">
      {/* Stat cards: semantic colors, larger numbers, elevation, hover */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((card) => {
          const value = stats[card.valueKey];
          const tint = TINT_CLASSES[card.tint];
          return (
            <Link key={card.label} href={card.href} className="group block">
              <div
                className={`rounded-2xl border bg-gradient-to-br ${tint} p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:shadow-none ${
                  loading ? "animate-pulse" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {card.label}
                  </p>
                  <span className="text-lg opacity-70" aria-hidden>{card.icon}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-foreground tabular-nums">
                    {loading ? "—" : value.toLocaleString()}
                  </span>
                  {card.trend && (
                    <span className="text-sm font-medium text-green-600 dark:text-green-400">
                      {card.trend}
                    </span>
                  )}
                </div>
                {card.subtext && (
                  <p className="mt-1 text-xs text-muted-foreground">{card.subtext}</p>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick actions: primary / outline / ghost hierarchy */}
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setShowAddTeacher(true)} size="sm">
          + Add Teacher
        </Button>
        <Button onClick={() => setShowCreateClass(true)} variant="outline" size="sm">
          Create Class
        </Button>
        <Button onClick={() => setShowSendNotice(true)} variant="ghost" size="sm">
          Send Notice
        </Button>
      </div>

      {showAddTeacher && (
        <QuickActionModal title="Add Teacher" onClose={() => setShowAddTeacher(false)}>
          <p className="mb-4 text-sm text-muted-foreground">
            Create a new teacher from the Users page. You can add a user and assign the Teacher role.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowAddTeacher(false)}>
              Cancel
            </Button>
            <Button size="sm" asChild>
              <Link href="/admin/users?addUser=Teacher">Go to Users</Link>
            </Button>
          </div>
        </QuickActionModal>
      )}
      {showCreateClass && (
        <QuickActionModal title="Create Class" onClose={() => setShowCreateClass(false)}>
          <p className="text-sm text-muted-foreground">
            Create a new class or section from Academic structure. Configure schedule and enrollment there.
          </p>
          <Button variant="outline" size="sm" className="mt-4" asChild>
            <Link href="/admin/academic/structure">Go to Academic</Link>
          </Button>
        </QuickActionModal>
      )}
      {showSendNotice && (
        <QuickActionModal title="Send Notice" onClose={() => setShowSendNotice(false)}>
          <p className="text-sm text-muted-foreground">
            Compose and send a notice to selected classes or guardians. This will be wired to communications.
          </p>
        </QuickActionModal>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Activity feed: section header, empty state with illustration + actions */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Activity Feed</h2>
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="all">All</option>
              <option value="Enrollments">Enrollments</option>
              <option value="Grades">Grades</option>
              <option value="Projects">Projects</option>
              <option value="System">System</option>
            </select>
          </div>
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {filteredActivity.length === 0 ? (
              <li className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-12 px-4 text-center">
                <span className="mb-3 text-4xl opacity-60" aria-hidden>📋</span>
                <p className="font-medium text-foreground">No recent activity</p>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  When students submit assignments or teachers post updates, they&apos;ll appear here.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActivityFilter("all")}
                  >
                    Refresh
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/admin/reports">View reports</Link>
                  </Button>
                </div>
              </li>
            ) : (
              filteredActivity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-border/50 bg-background/50 px-4 py-3 text-sm transition-colors hover:bg-accent/30"
                >
                  <span className="text-foreground">
                    <strong>{item.action}</strong> — {item.resource}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Alerts: priority visualization, actionable pending bar */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Alerts</h2>
          <ul className="space-y-3">
            {stats.pendingCount > 0 && (
              <li>
                <Link
                  href="/admin/users?status=PENDING"
                  className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-amber-600/5 p-4 transition-colors hover:from-amber-500/15 hover:to-amber-600/10 dark:from-amber-500/20 dark:to-amber-600/10"
                >
                  <span className="text-2xl" aria-hidden>⚠️</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">Pending approvals</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {stats.pendingCount} user{stats.pendingCount !== 1 ? "s" : ""} awaiting verification
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium text-primary">View →</span>
                </Link>
              </li>
            )}
            <li className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">System</span>
              <span className="ml-1.5">No critical alerts.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function QuickActionModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
