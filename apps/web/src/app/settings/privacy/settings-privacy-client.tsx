"use client";

import { useState, useEffect } from "react";
import { Button } from "@eduverse/ui";

const VISIBILITY_OPTIONS = [
  { value: "PRIVATE", label: "Private (only me)" },
  { value: "CLASS", label: "Class" },
  { value: "GRADE", label: "Grade" },
  { value: "SCHOOL", label: "School" },
  { value: "PUBLIC", label: "Public" },
];

const LEADERBOARD_OPTIONS = [
  { value: "ANONYMOUS", label: "Anonymous (e.g. Coder #1234)" },
  { value: "INITIALS", label: "Initials" },
  { value: "USERNAME", label: "Username" },
  { value: "REAL_NAME", label: "Real name" },
];

export function SettingsPrivacyClient() {
  const [defaultProjectVisibility, setDefaultProjectVisibility] = useState("PRIVATE");
  const [leaderboardVisibility, setLeaderboardVisibility] = useState("USERNAME");
  const [allowPeerMessaging, setAllowPeerMessaging] = useState(false);
  const [allowPortfolioPublic, setAllowPortfolioPublic] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/me/privacy")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setDefaultProjectVisibility(data.defaultProjectVisibility ?? "PRIVATE");
          setLeaderboardVisibility(data.leaderboardVisibility ?? "USERNAME");
          setAllowPeerMessaging(data.allowPeerMessaging ?? false);
          setAllowPortfolioPublic(data.allowPortfolioPublic ?? false);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/me/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultProjectVisibility,
          leaderboardVisibility,
          allowPeerMessaging,
          allowPortfolioPublic,
        }),
      });
      if (res.ok) {
        setMessage("Saved.");
      } else {
        setMessage("Failed to save.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-6 rounded-xl border border-border bg-card p-6">
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Default project visibility
        </label>
        <select
          value={defaultProjectVisibility}
          onChange={(e) => setDefaultProjectVisibility(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {VISIBILITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Leaderboard display name
        </label>
        <select
          value={leaderboardVisibility}
          onChange={(e) => setLeaderboardVisibility(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {LEADERBOARD_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="allowPeerMessaging"
          type="checkbox"
          checked={allowPeerMessaging}
          onChange={(e) => setAllowPeerMessaging(e.target.checked)}
          className="h-4 w-4 rounded border-input"
        />
        <label htmlFor="allowPeerMessaging" className="text-sm text-foreground">
          Allow peer messaging
        </label>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="allowPortfolioPublic"
          type="checkbox"
          checked={allowPortfolioPublic}
          onChange={(e) => setAllowPortfolioPublic(e.target.checked)}
          className="h-4 w-4 rounded border-input"
        />
        <label htmlFor="allowPortfolioPublic" className="text-sm text-foreground">
          Allow portfolio to be public (with consent)
        </label>
      </div>
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
