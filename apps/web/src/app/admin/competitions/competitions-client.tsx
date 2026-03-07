"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";
import { motion, AnimatePresence } from "framer-motion";

type Competition = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  scope: string;
  status: string;
  startDate: string;
  endDate: string;
  maxParticipants: number | null;
  entryCount: number;
  institutionName?: string;
};

const SCOPES = ["CLASS", "GRADE", "SCHOOL", "DISTRICT", "GLOBAL"];
const STATUSES = ["DRAFT", "OPEN", "IN_PROGRESS", "JUDGING", "CLOSED"];
const TYPES = ["CODE_GOLF", "GAME_JAM", "HACKATHON", "ALGORITHM_BATTLE"];

export function CompetitionsClient() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const fetchList = useCallback(async () => {
    const params = new URLSearchParams();
    if (scope) params.set("scope", scope);
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    const res = await fetch(`/api/competitions?${params}`);
    if (res.ok) {
      const data = await res.json();
      setCompetitions(data);
    }
  }, [scope, status, type]);

  useEffect(() => {
    setLoading(true);
    fetchList().finally(() => setLoading(false));
  }, [fetchList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="rounded border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="">All scopes</option>
            {SCOPES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace("_", " ")}</option>
            ))}
          </select>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>{t.replace("_", " ")}</option>
            ))}
          </select>
        </div>
        <Button onClick={() => setCreateOpen(true)}>+ Create competition</Button>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="rounded-lg border border-border bg-card overflow-hidden"
      >
        {loading ? (
          <div className="flex items-center justify-center p-12 text-muted-foreground">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="p-3 font-medium text-foreground">Title</th>
                <th className="p-3 font-medium text-foreground">Type</th>
                <th className="p-3 font-medium text-foreground">Scope</th>
                <th className="p-3 font-medium text-foreground">Status</th>
                <th className="p-3 font-medium text-foreground">Starts / Ends</th>
                <th className="p-3 font-medium text-foreground">Entries</th>
                <th className="p-3 font-medium text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="popLayout">
                {competitions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No competitions. Create one to get started.
                    </td>
                  </tr>
                ) : (
                  competitions.map((c, i) => (
                    <motion.tr
                      key={c.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-b border-border last:border-0"
                    >
                      <td className="p-3 font-medium text-foreground">{c.title}</td>
                      <td className="p-3 text-muted-foreground">{c.type.replace("_", " ")}</td>
                      <td className="p-3 text-muted-foreground">{c.scope}</td>
                      <td className="p-3">
                        <span className={`rounded px-2 py-0.5 text-xs font-medium ${
                          c.status === "OPEN" || c.status === "IN_PROGRESS" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" :
                          c.status === "CLOSED" ? "bg-muted text-muted-foreground" :
                          "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                        }`}>
                          {c.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">
                        {new Date(c.startDate).toLocaleDateString()} – {new Date(c.endDate).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-muted-foreground">{c.entryCount}</td>
                      <td className="p-3">
                        <Link
                          href={`/admin/competitions/${c.id}`}
                          className="text-primary hover:underline text-sm"
                        >
                          View / Judge
                        </Link>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        )}
      </motion.div>

      {createOpen && (
        <CreateCompetitionModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => { setCreateOpen(false); fetchList(); }}
        />
      )}
    </div>
  );
}

function CreateCompetitionModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("ALGORITHM_BATTLE");
  const [scope, setScope] = useState("SCHOOL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) { setError("Title required"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/competitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          type,
          scope,
          startDate: startDate || new Date().toISOString(),
          endDate: endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed");
        return;
      }
      const data = await res.json();
      onCreated();
      window.location.href = `/admin/competitions/${data.id}`;
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-lg"
      >
        <h2 className="mb-4 text-lg font-semibold text-foreground">Create competition</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-foreground">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-foreground">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace("_", " ")}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Scope</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              >
                {SCOPES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-foreground">Start</label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">End</label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create"}</Button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
