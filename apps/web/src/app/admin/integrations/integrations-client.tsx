"use client";

import { useState, useEffect } from "react";
import { Button } from "@eduverse/ui";
import Link from "next/link";

type Card = { id: string; name: string; description: string; icon: string };

const INTEGRATIONS: Card[] = [
  {
    id: "lms",
    name: "LMS",
    description: "Learning Management System (Canvas, Moodle, etc.). Sync courses and enrollments.",
    icon: "📚",
  },
  {
    id: "sis",
    name: "SIS",
    description: "Student Information System. Sync users, sections, and roster data.",
    icon: "🏫",
  },
];

export function IntegrationsClient() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [lmsUrl, setLmsUrl] = useState("");
  const [lmsKey, setLmsKey] = useState("");
  const [sisUrl, setSisUrl] = useState("");
  const [sisKey, setSisKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/integrations")
      .then((r) => r.ok ? r.json() : {})
      .then((data: { lms?: { baseUrl?: string; apiKey?: string }; sis?: { baseUrl?: string; apiKey?: string } }) => {
        if (data.lms) {
          setLmsUrl(data.lms.baseUrl ?? "");
          if (data.lms.apiKey && data.lms.apiKey !== "••••••••") setLmsKey(data.lms.apiKey);
        }
        if (data.sis) {
          setSisUrl(data.sis.baseUrl ?? "");
          if (data.sis.apiKey && data.sis.apiKey !== "••••••••") setSisKey(data.sis.apiKey);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(id: string) {
    setSaving(true);
    try {
      await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          id === "lms"
            ? { provider: "lms", baseUrl: lmsUrl, apiKey: lmsKey }
            : { provider: "sis", baseUrl: sisUrl, apiKey: sisKey }
        ),
      });
      setExpanded(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        LMS and SIS config are saved here and in <Link href="/admin/settings" className="text-primary hover:underline">System settings → API keys & integrations</Link>. Sentry, LogRocket, Meilisearch, Judge0 and more are in Settings.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
      {INTEGRATIONS.map((int) => (
        <div
          key={int.id}
          className="rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <div className="flex items-start gap-4">
            <span className="text-3xl" aria-hidden>
              {int.icon}
            </span>
            <div className="flex-1">
              <h2 className="font-semibold text-foreground">{int.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{int.description}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setExpanded(expanded === int.id ? null : int.id)}
              >
                {expanded === int.id ? "Hide" : "Configure"}
              </Button>
              {expanded === int.id && (
                <div className="mt-4 space-y-3 rounded-lg border border-border bg-muted/30 p-4">
                  {loading ? (
                    <p className="text-xs text-muted-foreground">Loading…</p>
                  ) : null}
                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Base URL
                    </label>
                    <input
                      type="url"
                      value={int.id === "lms" ? lmsUrl : sisUrl}
                      onChange={(e) =>
                        int.id === "lms" ? setLmsUrl(e.target.value) : setSisUrl(e.target.value)
                      }
                      placeholder="https://api.example.com"
                      className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      API Key (optional)
                    </label>
                    <input
                      type="password"
                      value={int.id === "lms" ? lmsKey : sisKey}
                      onChange={(e) =>
                        int.id === "lms" ? setLmsKey(e.target.value) : setSisKey(e.target.value)
                      }
                      placeholder="••••••••"
                      className="w-full rounded border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <Button size="sm" onClick={() => handleSave(int.id)} disabled={saving}>
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
