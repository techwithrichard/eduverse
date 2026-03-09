"use client";

/**
 * Login page with institution slug from query (?institution=acme) or default demo-eduverse.
 * Initial slug uses only URL searchParams so server and client match (avoids hydration error when
 * opening via 127.0.0.1 where hostname would otherwise be used).
 */
import { Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@eduverse/ui";

function LoginForm() {
  const searchParams = useSearchParams();
  const [slug, setSlug] = useState(
    () => searchParams.get("institution")?.trim() || "demo-eduverse"
  );
  useEffect(() => {
    const q = searchParams.get("institution");
    if (q?.trim()) {
      setSlug(q.trim());
      return;
    }
    if (typeof window === "undefined") return;
    const host = window.location.hostname;
    const parts = host.split(".");
    if (parts.length >= 3) {
      const sub = parts[0];
      if (sub && sub !== "www" && sub !== "app") setSlug(sub);
    }
  }, [searchParams]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        institutionSlug: slug.trim() || "demo-eduverse",
        redirect: false,
      });
      if (!res) {
        setError("Sign-in failed. The server may be unreachable. Check that the app is running and NEXTAUTH_URL in .env matches your browser URL (e.g. http://localhost:3000).");
        return;
      }
      if (res.status === 429) {
        setError("Too many login attempts. Please try again in 15 minutes.");
        return;
      }
      if (res.error) {
        setError(typeof res.error === "string" ? res.error : "Invalid email, password, or institution.");
        return;
      }
      if (!res.ok) {
        setError("Sign-in failed. Please check your email, password, and institution slug.");
        return;
      }
      const raw = searchParams.get("callbackUrl") || "/dashboard";
      const callback = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
      window.location.href = callback;
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-card p-6 shadow-sm">
        <h1 className="mb-2 text-xl font-semibold text-foreground">Eduverse Code</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Sign in to your institution
          {slug && (
            <span className="ml-1 font-medium text-foreground">
              ({slug})
            </span>
          )}
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="institution" className="mb-1 block text-sm font-medium text-foreground">
              Institution
            </label>
            <input
              id="institution"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. demo-eduverse"
            />
          </div>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-foreground">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="you@school.edu"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
            >
              {error}
            </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Request access
          </Link>
          {" · "}
          <a href="/family" className="font-medium text-primary hover:underline">
            Family portal
          </a>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-background"><p className="text-muted-foreground">Loading…</p></main>}>
      <LoginForm />
    </Suspense>
  );
}
