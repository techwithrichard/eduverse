"use client";

/**
 * Dashboard: stat cards (skeleton), quick actions, activity feed, alerts (requirements 6.2).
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

      {/* Stat cards with skeleton-ready layout */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Students", value: stats.studentCount, href: "/admin/users?role=Student", trend: "+5%" },
          { label: "Teachers", value: stats.teacherCount, href: "/admin/users?role=Teacher", trend: "0%" },
          { label: "Classes", value: stats.classCount, href: "/admin/academic/structure", trend: "+2%" },
          { label: "Pending", value: stats.pendingCount, href: "/admin/users?status=PENDING", trend: "" },
        ].map((card) => (
          <Link key={card.label} href={card.href}>
            <div
              className={`rounded-lg border border-border bg-card p-4 shadow-sm transition hover:bg-accent/50 ${
                loading ? "animate-pulse" : ""
              }`}
            >
              <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">
                  {loading ? "—" : card.value.toLocaleString()}
                </span>
                {card.trend && (
                  <span className="text-xs text-green-600 dark:text-green-400">{card.trend}</span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick actions bar (modals) */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setShowAddTeacher(true)} size="sm">
          Add Teacher
        </Button>
        <Button onClick={() => setShowCreateClass(true)} variant="outline" size="sm">
          Create Class
        </Button>
        <Button onClick={() => setShowSendNotice(true)} variant="outline" size="sm">
          Send Notice
        </Button>
      </div>
      {showAddTeacher && (
        <QuickActionModal title="Add Teacher" onClose={() => setShowAddTeacher(false)}>
          <p className="text-sm text-muted-foreground">Add Teacher modal — connect to user stepper.</p>
        </QuickActionModal>
      )}
      {showCreateClass && (
        <QuickActionModal title="Create Class" onClose={() => setShowCreateClass(false)}>
          <p className="text-sm text-muted-foreground">Create Class modal — connect to section form.</p>
        </QuickActionModal>
      )}
      {showSendNotice && (
        <QuickActionModal title="Send Notice" onClose={() => setShowSendNotice(false)}>
          <p className="text-sm text-muted-foreground">Send Notice modal — compose and target.</p>
        </QuickActionModal>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Activity feed: infinite scroll, filter */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Activity Feed</h2>
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className="rounded border border-input bg-background px-2 py-1 text-xs"
            >
              <option value="all">All</option>
              <option value="Enrollments">Enrollments</option>
              <option value="Grades">Grades</option>
              <option value="Projects">Projects</option>
              <option value="System">System</option>
            </select>
          </div>
          <ul className="max-h-80 space-y-2 overflow-y-auto">
            {(() => {
              const filtered = activityItems.filter(
                (a) => activityFilter === "all" || a.resource === activityFilter
              ).slice(0, 20);
              if (filtered.length === 0) {
                return (
                  <li className="rounded border border-border/50 bg-background/50 px-3 py-4 text-center text-sm text-muted-foreground">
                    No activity yet
                  </li>
                );
              }
              return filtered.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded border border-border/50 bg-background/50 px-3 py-2 text-sm"
                >
                  <span className="text-foreground">
                    <strong>{item.action}</strong> — {item.resource}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ));
            })()}
          </ul>
        </div>

        {/* Alerts panel: priority Critical > Warning > Info */}
        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="mb-3 font-semibold text-foreground">Alerts</h2>
          <ul className="space-y-2">
            {stats.pendingCount > 0 && (
              <li className="flex items-center justify-between rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm dark:border-amber-800 dark:bg-amber-950/30">
                <span>Pending approvals: {stats.pendingCount} user(s)</span>
                <Link href="/admin/users?status=PENDING" className="text-primary hover:underline">
                  View
                </Link>
              </li>
            )}
            <li className="rounded border border-border/50 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              No critical alerts.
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-lg border border-border bg-card p-4 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">{title}</h3>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            ×
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
