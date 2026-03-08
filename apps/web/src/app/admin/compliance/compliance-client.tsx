"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@eduverse/ui";

const RETENTION_DAYS = 90;

type LogRow = {
  id: string;
  userId: string | null;
  userEmail: string;
  userName: string;
  action: string;
  resource: string;
  resourceId: string | null;
  details: unknown;
  ipAddress: string | null;
  createdAt: string;
};

export function ComplianceClient() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [userIdFilter, setUserIdFilter] = useState("");

  const fetchLogs = useCallback(
    async (cursor?: string | null) => {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("limit", "50");
      if (cursor) params.set("cursor", cursor);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (actionFilter) params.set("action", actionFilter);
      if (userIdFilter) params.set("userId", userIdFilter);
      const res = await fetch(`/api/admin/audit-logs?${params}`);
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (cursor) setLogs((prev) => [...prev, ...data.logs]);
      else setLogs(data.logs ?? []);
      setNextCursor(data.nextCursor);
      setLoading(false);
    },
    [from, to, actionFilter, userIdFilter]
  );

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const exportCsv = (type: "users" | "audit") => {
    const params = new URLSearchParams();
    params.set("format", "csv");
    if (type === "audit") {
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (actionFilter) params.set("action", actionFilter);
      if (userIdFilter) params.set("userId", userIdFilter);
    }
    window.open(
      type === "users"
        ? `/api/admin/export/users?${params}`
        : `/api/admin/export/audit?${params}`,
      "_blank"
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-800 dark:bg-amber-950/20">
        <h2 className="font-medium text-foreground">Retention policy</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Audit logs are retained for <strong>{RETENTION_DAYS} days</strong>. Export logs
          periodically for long-term compliance. Configure retention in institution settings when
          available.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-medium text-foreground">Data export</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Export users or audit log as CSV/JSON for backup and compliance.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          For more report types (overview, academic, assignments) and view/export options (Summary, Table, CSV, JSON, Print/PDF), use{" "}
          <a href="/admin/reports" className="text-primary hover:underline">Reports</a>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => exportCsv("users")}>
            Export users (CSV)
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportCsv("audit")}>
            Export audit log (CSV)
          </Button>
          <a
            href="/api/admin/export/users?format=json"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            Export users (JSON)
          </a>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <h2 className="border-b border-border px-4 py-3 font-medium text-foreground">
          Audit log
        </h2>
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-border bg-muted/20">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-40 rounded border border-input bg-background px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="User ID"
            value={userIdFilter}
            onChange={(e) => setUserIdFilter(e.target.value)}
            className="w-48 rounded border border-input bg-background px-3 py-2 text-sm"
          />
          <Button size="sm" onClick={() => fetchLogs()}>
            Apply
          </Button>
        </div>
        <div className="overflow-x-auto">
          {loading && logs.length === 0 ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : logs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No audit log entries.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-2 text-left font-medium text-foreground">Time</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">User</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">Action</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">Resource</th>
                  <th className="px-4 py-2 text-left font-medium text-foreground">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-border/80 hover:bg-muted/20">
                    <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2">
                      <span className="font-medium text-foreground">{l.userName || l.userEmail || l.userId || "—"}</span>
                      {l.userEmail && (
                        <span className="block text-xs text-muted-foreground">{l.userEmail}</span>
                      )}
                    </td>
                    <td className="px-4 py-2 font-medium text-foreground">{l.action}</td>
                    <td className="px-4 py-2 text-muted-foreground">
                      {l.resource}
                      {l.resourceId ? ` (${l.resourceId})` : ""}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground max-w-xs truncate">
                      {l.details != null ? JSON.stringify(l.details) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {nextCursor && (
          <div className="border-t border-border p-3">
            <Button variant="outline" size="sm" onClick={() => fetchLogs(nextCursor)} disabled={loading}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
