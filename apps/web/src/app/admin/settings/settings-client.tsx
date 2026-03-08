"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@eduverse/ui";
import type { InstitutionSettings } from "@/app/api/admin/settings/route";

type TabId = "general" | "email" | "integrations" | "security" | "features" | "lms-sis" | "compliance";

interface SettingsData {
  institution: { id: string; name: string; slug: string; primaryColor: string; tier: string; status: string };
  settings: InstitutionSettings;
}

const TABS: { id: TabId; label: string }[] = [
  { id: "general", label: "General" },
  { id: "email", label: "Email" },
  { id: "integrations", label: "API keys" },
  { id: "lms-sis", label: "Integrations" },
  { id: "security", label: "Security" },
  { id: "features", label: "Features" },
  { id: "compliance", label: "Compliance" },
];

const LMS_SIS_CARDS = [
  { id: "lms", name: "LMS", description: "Learning Management System (Canvas, Moodle, etc.). Sync courses and enrollments.", icon: "📚" },
  { id: "sis", name: "SIS", description: "Student Information System. Sync users, sections, and roster data.", icon: "🏫" },
] as const;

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

const DEFAULT_SETTINGS: InstitutionSettings = {
  email: {},
  integrations: {},
  general: { timezone: "America/New_York", auditRetentionDays: 90 },
  security: { sessionMaxAgeDays: 30 },
  features: { competitionsEnabled: true, familyPortalEnabled: true, notificationsEmailEnabled: false },
};

const RETENTION_DAYS = 90;

export function SettingsClient({ initialTab }: { initialTab?: string }) {
  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>(
    initialTab && TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "general"
  );
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<SettingsData["institution"]> & { settings: InstitutionSettings }>({
    settings: { ...DEFAULT_SETTINGS },
  });
  const [lmsSisExpanded, setLmsSisExpanded] = useState<string | null>(null);
  const [complianceLogs, setComplianceLogs] = useState<LogRow[]>([]);
  const [complianceCursor, setComplianceCursor] = useState<string | null>(null);
  const [complianceLoading, setComplianceLoading] = useState(false);
  const [complianceFrom, setComplianceFrom] = useState("");
  const [complianceTo, setComplianceTo] = useState("");
  const [complianceAction, setComplianceAction] = useState("");
  const [complianceUserId, setComplianceUserId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) {
        setError("Failed to load settings");
        return;
      }
      const json = await res.json();
      setData(json);
      setForm({
        name: json.institution?.name,
        slug: json.institution?.slug,
        primaryColor: json.institution?.primaryColor,
        settings: { ...DEFAULT_SETTINGS, ...json.settings },
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const fetchComplianceLogs = useCallback(
    async (cursor?: string | null) => {
      setComplianceLoading(true);
      const params = new URLSearchParams();
      params.set("limit", "50");
      if (cursor) params.set("cursor", cursor);
      if (complianceFrom) params.set("from", complianceFrom);
      if (complianceTo) params.set("to", complianceTo);
      if (complianceAction) params.set("action", complianceAction);
      if (complianceUserId) params.set("userId", complianceUserId);
      const res = await fetch(`/api/admin/audit-logs?${params}`);
      if (!res.ok) {
        setComplianceLoading(false);
        return;
      }
      const json = await res.json();
      if (cursor) setComplianceLogs((prev) => [...prev, ...(json.logs ?? [])]);
      else setComplianceLogs(json.logs ?? []);
      setComplianceCursor(json.nextCursor ?? null);
      setComplianceLoading(false);
    },
    [complianceFrom, complianceTo, complianceAction, complianceUserId]
  );

  useEffect(() => {
    if (activeTab === "compliance") fetchComplianceLogs();
  }, [activeTab, fetchComplianceLogs]);

  const exportCsv = (type: "users" | "audit") => {
    const params = new URLSearchParams();
    params.set("format", "csv");
    if (type === "audit") {
      if (complianceFrom) params.set("from", complianceFrom);
      if (complianceTo) params.set("to", complianceTo);
      if (complianceAction) params.set("action", complianceAction);
      if (complianceUserId) params.set("userId", complianceUserId);
    }
    window.open(
      type === "users" ? `/api/admin/export/users?${params}` : `/api/admin/export/audit?${params}`,
      "_blank"
    );
  };

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          primaryColor: form.primaryColor,
          settings: form.settings,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error ?? "Failed to save");
        return;
      }
      await load();
    } finally {
      setSaving(false);
    }
  }

  const updateSettings = (path: keyof InstitutionSettings, key: string, value: unknown) => {
    setForm((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [path]: {
          ...(prev.settings?.[path] as object),
          [key]: value,
        },
      },
    }));
  };

  const updateNested = (path: keyof InstitutionSettings, nested: string, key: string, value: unknown) => {
    setForm((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [path]: {
          ...(prev.settings?.[path] as object),
          [nested]: {
            ...((prev.settings?.[path] as Record<string, object>)?.[nested] as object),
            [key]: value,
          },
        },
      },
    }));
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-t px-4 py-2 text-sm font-medium ${
              activeTab === t.id ? "border border-b-0 border-border bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-6">
        {activeTab === "general" && (
          <div className="space-y-4 max-w-xl">
            <h2 className="text-lg font-semibold text-foreground">General</h2>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Institution name</label>
              <input
                type="text"
                value={form.name ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="My School"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Institution slug (URL)</label>
              <input
                type="text"
                value={form.slug ?? ""}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm font-mono"
                placeholder="my-school"
              />
              <p className="mt-1 text-xs text-muted-foreground">Used in login and subdomains. Letters, numbers, hyphens only.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Primary color</label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={form.primaryColor ?? "#6366f1"}
                  onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                  className="h-10 w-14 rounded border border-input cursor-pointer"
                />
                <input
                  type="text"
                  value={form.primaryColor ?? "#6366f1"}
                  onChange={(e) => setForm((p) => ({ ...p, primaryColor: e.target.value }))}
                  className="flex-1 rounded border border-input bg-background px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Default timezone</label>
              <input
                type="text"
                value={form.settings?.general?.timezone ?? "America/New_York"}
                onChange={(e) => updateSettings("general", "timezone", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="America/New_York"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Audit log retention (days)</label>
              <input
                type="number"
                min={30}
                max={365}
                value={form.settings?.general?.auditRetentionDays ?? 90}
                onChange={(e) => updateSettings("general", "auditRetentionDays", e.target.value ? parseInt(e.target.value, 10) : undefined)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === "email" && (
          <div className="space-y-4 max-w-xl">
            <h2 className="text-lg font-semibold text-foreground">Email (SMTP)</h2>
            <p className="text-sm text-muted-foreground">Configure outgoing email for notifications and welcome emails.</p>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">SMTP host</label>
              <input
                type="text"
                value={form.settings?.email?.smtpHost ?? ""}
                onChange={(e) => updateSettings("email", "smtpHost", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="smtp.example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">SMTP port</label>
              <input
                type="number"
                value={form.settings?.email?.smtpPort ?? ""}
                onChange={(e) => updateSettings("email", "smtpPort", e.target.value ? parseInt(e.target.value, 10) : undefined)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="587"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">SMTP user</label>
              <input
                type="text"
                value={form.settings?.email?.smtpUser ?? ""}
                onChange={(e) => updateSettings("email", "smtpUser", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="noreply@school.edu"
                autoComplete="off"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">SMTP password</label>
              <input
                type="password"
                value={form.settings?.email?.smtpPassword ?? ""}
                onChange={(e) => updateSettings("email", "smtpPassword", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">From email</label>
              <input
                type="email"
                value={form.settings?.email?.smtpFromEmail ?? ""}
                onChange={(e) => updateSettings("email", "smtpFromEmail", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="noreply@school.edu"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">From name</label>
              <input
                type="text"
                value={form.settings?.email?.smtpFromName ?? ""}
                onChange={(e) => updateSettings("email", "smtpFromName", e.target.value)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                placeholder="Eduverse Code"
              />
            </div>
          </div>
        )}

        {activeTab === "integrations" && (
          <div className="space-y-6 max-w-2xl">
            <h2 className="text-lg font-semibold text-foreground">API keys</h2>
            <p className="text-sm text-muted-foreground">Sentry, LogRocket, Meilisearch, Judge0. LMS/SIS are in the Integrations tab.</p>

            <section className="rounded border border-border bg-muted/20 p-4 space-y-3">
              <h3 className="font-medium text-foreground">Sentry (error tracking)</h3>
              <input type="url" placeholder="DSN (e.g. https://...@sentry.io/...)" value={form.settings?.integrations?.sentryDsn ?? ""} onChange={(e) => updateSettings("integrations", "sentryDsn", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" />
            </section>

            <section className="rounded border border-border bg-muted/20 p-4 space-y-3">
              <h3 className="font-medium text-foreground">LogRocket (session replay)</h3>
              <input type="text" placeholder="App ID" value={form.settings?.integrations?.logRocketAppId ?? ""} onChange={(e) => updateSettings("integrations", "logRocketAppId", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" />
            </section>

            <section className="rounded border border-border bg-muted/20 p-4 space-y-3">
              <h3 className="font-medium text-foreground">Meilisearch (search)</h3>
              <input type="text" placeholder="Host (e.g. http://localhost:7700)" value={form.settings?.integrations?.meilisearchHost ?? ""} onChange={(e) => updateSettings("integrations", "meilisearchHost", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" />
              <input type="password" placeholder="API key" value={form.settings?.integrations?.meilisearchApiKey ?? ""} onChange={(e) => updateSettings("integrations", "meilisearchApiKey", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" autoComplete="new-password" />
            </section>

            <section className="rounded border border-border bg-muted/20 p-4 space-y-3">
              <h3 className="font-medium text-foreground">Judge0 (code execution)</h3>
              <input type="url" placeholder="API URL" value={form.settings?.integrations?.judge0Url ?? ""} onChange={(e) => updateSettings("integrations", "judge0Url", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" />
              <input type="password" placeholder="API key" value={form.settings?.integrations?.judge0ApiKey ?? ""} onChange={(e) => updateSettings("integrations", "judge0ApiKey", e.target.value)} className="w-full rounded border border-input bg-background px-3 py-2 text-sm" autoComplete="new-password" />
            </section>
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-4 max-w-xl">
            <h2 className="text-lg font-semibold text-foreground">Security</h2>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Session max age (days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={form.settings?.security?.sessionMaxAgeDays ?? 30}
                onChange={(e) => updateSettings("security", "sessionMaxAgeDays", e.target.value ? parseInt(e.target.value, 10) : undefined)}
                className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">Users are signed out after this many days of inactivity (JWT/session).</p>
            </div>
          </div>
        )}

        {activeTab === "features" && (
          <div className="space-y-4 max-w-xl">
            <h2 className="text-lg font-semibold text-foreground">Features</h2>
            <p className="text-sm text-muted-foreground">Enable or disable product areas for your institution.</p>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.settings?.features?.competitionsEnabled ?? true}
                onChange={(e) => updateSettings("features", "competitionsEnabled", e.target.checked)}
                className="rounded border-input"
              />
              <span className="text-sm text-foreground">Competitions (code jams, leaderboards)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.settings?.features?.familyPortalEnabled ?? true}
                onChange={(e) => updateSettings("features", "familyPortalEnabled", e.target.checked)}
                className="rounded border-input"
              />
              <span className="text-sm text-foreground">Family portal (guardian view)</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.settings?.features?.notificationsEmailEnabled ?? false}
                onChange={(e) => updateSettings("features", "notificationsEmailEnabled", e.target.checked)}
                className="rounded border-input"
              />
              <span className="text-sm text-foreground">Send notification emails (requires SMTP)</span>
            </label>
          </div>
        )}

        {activeTab === "lms-sis" && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-foreground">Integrations</h2>
            <p className="text-sm text-muted-foreground">Connect to LMS and SIS. Same data as API keys tab; use Save changes below to persist.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {LMS_SIS_CARDS.map((int) => (
                <div key={int.id} className="rounded-xl border border-border bg-muted/20 p-5">
                  <div className="flex items-start gap-4">
                    <span className="text-3xl" aria-hidden>{int.icon}</span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{int.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{int.description}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => setLmsSisExpanded(lmsSisExpanded === int.id ? null : int.id)}
                      >
                        {lmsSisExpanded === int.id ? "Hide" : "Configure"}
                      </Button>
                      {lmsSisExpanded === int.id && (
                        <div className="mt-4 space-y-3 rounded-lg border border-border bg-background p-4">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-foreground">Base URL</label>
                            <input
                              type="url"
                              value={int.id === "lms" ? (form.settings?.integrations?.lms?.baseUrl ?? "") : (form.settings?.integrations?.sis?.baseUrl ?? "")}
                              onChange={(e) => updateNested("integrations", int.id, "baseUrl", e.target.value)}
                              placeholder="https://api.example.com"
                              className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-foreground">API key (optional)</label>
                            <input
                              type="password"
                              value={int.id === "lms" ? (form.settings?.integrations?.lms?.apiKey ?? "") : (form.settings?.integrations?.sis?.apiKey ?? "")}
                              onChange={(e) => updateNested("integrations", int.id, "apiKey", e.target.value)}
                              placeholder="••••••••"
                              className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                              autoComplete="new-password"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "compliance" && (
          <div className="space-y-6">
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-800 dark:bg-amber-950/20">
              <h2 className="font-medium text-foreground">Retention policy</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Audit logs are retained for <strong>{form.settings?.general?.auditRetentionDays ?? RETENTION_DAYS} days</strong>. Export logs periodically for long-term compliance. Configure retention in the General tab.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <h2 className="font-medium text-foreground">Data export</h2>
              <p className="mt-1 text-sm text-muted-foreground">Export users or audit log as CSV/JSON for backup and compliance.</p>
              <p className="mt-2 text-xs text-muted-foreground">
                More report types and view/export options: <a href="/admin/reports" className="text-primary hover:underline">Reports</a>.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => exportCsv("users")}>Export users (CSV)</Button>
                <Button variant="outline" size="sm" onClick={() => exportCsv("audit")}>Export audit log (CSV)</Button>
                <a href="/api/admin/export/users?format=json" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent">Export users (JSON)</a>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <h2 className="border-b border-border px-4 py-3 font-medium text-foreground">Audit log</h2>
              <div className="flex flex-wrap items-center gap-3 p-4 border-b border-border bg-muted/20">
                <input type="date" value={complianceFrom} onChange={(e) => setComplianceFrom(e.target.value)} className="rounded border border-input bg-background px-3 py-2 text-sm" />
                <input type="date" value={complianceTo} onChange={(e) => setComplianceTo(e.target.value)} className="rounded border border-input bg-background px-3 py-2 text-sm" />
                <input type="text" placeholder="Action" value={complianceAction} onChange={(e) => setComplianceAction(e.target.value)} className="w-40 rounded border border-input bg-background px-3 py-2 text-sm" />
                <input type="text" placeholder="User ID" value={complianceUserId} onChange={(e) => setComplianceUserId(e.target.value)} className="w-48 rounded border border-input bg-background px-3 py-2 text-sm" />
                <Button size="sm" onClick={() => fetchComplianceLogs()}>Apply</Button>
              </div>
              <div className="overflow-x-auto">
                {complianceLoading && complianceLogs.length === 0 ? (
                  <div className="flex justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : complianceLogs.length === 0 ? (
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
                      {complianceLogs.map((l) => (
                        <tr key={l.id} className="border-b border-border/80 hover:bg-muted/20">
                          <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                          <td className="px-4 py-2">
                            <span className="font-medium text-foreground">{l.userName || l.userEmail || l.userId || "—"}</span>
                            {l.userEmail && <span className="block text-xs text-muted-foreground">{l.userEmail}</span>}
                          </td>
                          <td className="px-4 py-2 font-medium text-foreground">{l.action}</td>
                          <td className="px-4 py-2 text-muted-foreground">{l.resource}{l.resourceId ? ` (${l.resourceId})` : ""}</td>
                          <td className="px-4 py-2 text-muted-foreground max-w-xs truncate">{l.details != null ? JSON.stringify(l.details) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              {complianceCursor && (
                <div className="border-t border-border p-3">
                  <Button variant="outline" size="sm" onClick={() => fetchComplianceLogs(complianceCursor)} disabled={complianceLoading}>Load more</Button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-border">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
