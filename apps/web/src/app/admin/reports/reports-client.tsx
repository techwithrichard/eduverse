"use client";

import { useState, useCallback, useEffect } from "react";
import { Button } from "@eduverse/ui";

type ReportType = "overview" | "users" | "academic" | "assignments" | "audit";
type ViewMode = "summary" | "table";

interface ReportData {
  generatedAt: string;
  reportType: string;
  summary: Record<string, unknown>;
  rows: Record<string, unknown>[];
}

const REPORT_LABELS: Record<ReportType, string> = {
  overview: "Institution overview",
  users: "Users & roles",
  academic: "Academic structure",
  assignments: "Assignments & submissions",
  audit: "Audit activity",
};

export function ReportsClient() {
  const [reportType, setReportType] = useState<ReportType>("overview");
  const [viewMode, setViewMode] = useState<ViewMode>("summary");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ type: reportType, format: "json" });
    if (reportType === "audit") {
      if (from) params.set("from", from);
      if (to) params.set("to", to);
    }
    try {
      const res = await fetch(`/api/admin/reports?${params}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error ?? "Failed to load report");
        setData(null);
        return;
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError("Network error");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [reportType, from, to]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const exportFormat = async (format: "csv" | "json") => {
    const params = new URLSearchParams({ type: reportType, format });
    if (reportType === "audit") {
      if (from) params.set("from", from);
      if (to) params.set("to", to);
    }
    const url = `/api/admin/reports?${params}`;
    if (format === "json") {
      const res = await fetch(url);
      if (!res.ok) return;
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `report-${reportType}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } else {
      window.open(url, "_blank");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 print:space-y-2">
      {/* Controls - hidden when printing */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4 print:hidden">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Report type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="rounded border border-input bg-background px-3 py-2 text-sm"
          >
            {(Object.keys(REPORT_LABELS) as ReportType[]).map((t) => (
              <option key={t} value={t}>
                {REPORT_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        {reportType === "audit" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">From</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">To</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </>
        )}
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">View</label>
          <div className="flex rounded border border-input bg-background p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("summary")}
              className={`rounded px-3 py-1.5 text-sm ${viewMode === "summary" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded px-3 py-1.5 text-sm ${viewMode === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Table
            </button>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-end gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchReport()} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportFormat("csv")} disabled={loading}>
              Download CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportFormat("json")} disabled={loading}>
              Download JSON
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} disabled={loading}>
              Print / PDF
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200 print:hidden">
          {error}
        </div>
      )}

      {loading && !data && (
        <div className="flex justify-center py-12 print:hidden">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}

      {data && !loading && (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="border-b border-border bg-muted/20 px-4 py-2 text-sm text-muted-foreground">
            {REPORT_LABELS[reportType as ReportType]} — generated {new Date(data.generatedAt).toLocaleString()}
          </div>
          <div className="p-4">
            {viewMode === "summary" && (
              <ReportSummary reportType={reportType as ReportType} summary={data.summary} rows={data.rows} />
            )}
            {viewMode === "table" && <ReportTable rows={data.rows} reportType={reportType as ReportType} />}
          </div>
        </div>
      )}
    </div>
  );
}

function ReportSummary({
  reportType,
  summary,
  rows,
}: {
  reportType: ReportType;
  summary: Record<string, unknown>;
  rows: Record<string, unknown>[];
}) {
  if (reportType === "overview" && summary && typeof summary === "object" && "students" in summary) {
    const s = summary as Record<string, number>;
    const cards = [
      { label: "Students", value: s.students },
      { label: "Teachers", value: s.teachers },
      { label: "Sections", value: s.sections },
      { label: "Pending", value: s.pendingApprovals },
      { label: "Enrollments", value: s.enrollments },
      { label: "Assignments", value: s.assignments },
      { label: "Submissions", value: s.submissions },
      { label: "Graded", value: s.gradedSubmissions },
      { label: "Submission rate (%)", value: s.submissionRate ?? "—" },
    ];
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-border bg-background/50 p-4">
            <p className="text-sm font-medium text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{String(c.value)}</p>
          </div>
        ))}
      </div>
    );
  }

  if (reportType === "users" && summary) {
    const byRole = (summary.byRole as Record<string, number>) ?? {};
    const byStatus = (summary.byStatus as Record<string, number>) ?? {};
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium text-foreground">By role</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(byRole).map(([name, count]) => (
              <li key={name} className="flex justify-between">
                <span className="text-muted-foreground">{name}</span>
                <span className="font-medium text-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">By status</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {Object.entries(byStatus).map(([name, count]) => (
              <li key={name} className="flex justify-between">
                <span className="text-muted-foreground">{name}</span>
                <span className="font-medium text-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (reportType === "academic" && summary) {
    const s = summary as { totalSections?: number; totalEnrolled?: number; avgUtilization?: number };
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Total sections</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.totalSections ?? 0}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Total enrolled</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.totalEnrolled ?? 0}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Avg. utilization %</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.avgUtilization ?? 0}%</p>
        </div>
      </div>
    );
  }

  if (reportType === "assignments" && summary) {
    const s = summary as { totalAssignments?: number; totalSubmissions?: number; totalGraded?: number };
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Assignments</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.totalAssignments ?? 0}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Submissions</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.totalSubmissions ?? 0}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/50 p-4">
          <p className="text-sm font-medium text-muted-foreground">Graded</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{s.totalGraded ?? 0}</p>
        </div>
      </div>
    );
  }

  if (reportType === "audit" && summary) {
    const s = summary as { totalEntries?: number };
    return (
      <div className="rounded-lg border border-border bg-background/50 p-4">
        <p className="text-sm font-medium text-muted-foreground">Log entries in range</p>
        <p className="mt-1 text-2xl font-bold text-foreground">{s.totalEntries ?? 0}</p>
      </div>
    );
  }

  if (rows.length > 0) {
    const keys = Object.keys(rows[0]);
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {keys.map((k) => (
                <th key={k} className="px-3 py-2 text-left font-medium text-foreground capitalize">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 20).map((row, i) => (
              <tr key={i} className="border-b border-border/80">
                {keys.map((k) => (
                  <td key={k} className="px-3 py-2 text-muted-foreground">
                    {String((row as Record<string, unknown>)[k] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 20 && (
          <p className="mt-2 text-xs text-muted-foreground">Showing first 20 of {rows.length} rows. Use Table view or export for full data.</p>
        )}
      </div>
    );
  }

  return <p className="text-sm text-muted-foreground">No data for this report.</p>;
}

function ReportTable({ rows, reportType }: { rows: Record<string, unknown>[]; reportType: ReportType }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No rows.</p>;
  }
  const keys = Object.keys(rows[0]);
  const printClass = "print:block";
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            {keys.map((k) => (
              <th key={k} className="px-3 py-2 text-left font-medium text-foreground capitalize whitespace-nowrap">
                {k.replace(/([A-Z])/g, " $1").trim()}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/80 hover:bg-muted/20 print:hover:bg-transparent">
              {keys.map((k) => (
                <td key={k} className="px-3 py-2 text-muted-foreground max-w-xs truncate print:max-w-none">
                  {String((row as Record<string, unknown>)[k] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground print:mt-4">
        {reportType} report — {rows.length} row(s) — {new Date().toLocaleString()}
      </p>
    </div>
  );
}
