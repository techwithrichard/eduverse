"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";

type SearchHit = {
  id: string;
  title: string;
  subtitle?: string;
  type: "user" | "project" | "assignment";
  url?: string;
};

type SearchResult = {
  users: SearchHit[];
  projects: SearchHit[];
  assignments: SearchHit[];
};

const DEBOUNCE_MS = 300;

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  const runSearch = useCallback(async (q: string) => {
    if (!q) {
      setResults({ users: [], projects: [], assignments: [] });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      } else {
        setResults({ users: [], projects: [], assignments: [] });
      }
    } catch {
      setResults({ users: [], projects: [], assignments: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debouncedQuery) runSearch(debouncedQuery);
    else setResults(null);
  }, [debouncedQuery, runSearch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        if (!open) {
          setQuery("");
          setResults(null);
          setTimeout(() => inputRef.current?.focus(), 50);
        }
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  const hasResults = results && (results.users.length > 0 || results.projects.length > 0 || results.assignments.length > 0);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50"
        aria-hidden
        onClick={() => setOpen(false)}
      />
      <div
        role="dialog"
        aria-label="Global search"
        className="fixed left-1/2 top-[20%] z-50 w-full max-w-xl -translate-x-1/2 rounded-lg border border-border bg-card shadow-xl"
      >
        <div className="flex items-center border-b border-border px-3">
          <span className="text-muted-foreground" aria-hidden>
            <SearchIcon />
          </span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users, projects, assignments…"
            className="flex-1 bg-transparent px-3 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none"
            autoComplete="off"
          />
          <kbd className="hidden rounded border border-border bg-muted px-2 py-1 text-xs text-muted-foreground sm:inline">
            Esc
          </kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loading && (
            <p className="py-4 text-center text-sm text-muted-foreground">Searching…</p>
          )}
          {!loading && query.trim() && !hasResults && (
            <p className="py-4 text-center text-sm text-muted-foreground">No results.</p>
          )}
          {!loading && hasResults && results && (
            <div className="space-y-4">
              {results.users.length > 0 && (
                <Section title="Users" hits={results.users} onNavigate={close} />
              )}
              {results.projects.length > 0 && (
                <Section title="Projects" hits={results.projects} onNavigate={close} />
              )}
              {results.assignments.length > 0 && (
                <Section title="Assignments" hits={results.assignments} onNavigate={close} />
              )}
            </div>
          )}
          {!query.trim() && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Type to search. Use <kbd className="rounded border border-border bg-muted px-1 text-xs">⌘K</kbd> to toggle.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function SearchIcon() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function Section({
  title,
  hits,
  onNavigate,
}: {
  title: string;
  hits: SearchHit[];
  onNavigate: () => void;
}) {
  return (
    <div>
      <p className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
      <ul className="space-y-0.5">
        {hits.map((hit) => (
          <li key={`${hit.type}-${hit.id}`}>
            {hit.url ? (
              <Link
                href={hit.url}
                onClick={onNavigate}
                className="flex flex-col gap-0.5 rounded-md px-3 py-2 text-left text-sm hover:bg-accent focus:bg-accent focus:outline-none"
              >
                <span className="font-medium text-foreground">{hit.title}</span>
                {hit.subtitle && (
                  <span className="text-xs text-muted-foreground truncate">{hit.subtitle}</span>
                )}
              </Link>
            ) : (
              <div className="rounded-md px-3 py-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{hit.title}</span>
                {hit.subtitle && <span className="ml-2 text-xs">{hit.subtitle}</span>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
