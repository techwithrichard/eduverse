import Link from "next/link";
import { Button } from "@eduverse/ui";

/**
 * Shown when no route matches (404). Helps users get back to the app.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <h1 className="mb-2 text-2xl font-bold text-foreground">Page not found</h1>
      <p className="mb-6 text-muted-foreground">
        This page could not be found. The URL may be wrong or the app may not be running correctly.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Go to home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
      <p className="mt-8 max-w-md text-xs text-muted-foreground">
        Run the web app from the repo root with <code className="rounded bg-muted px-1 py-0.5">pnpm dev</code> or{" "}
        <code className="rounded bg-muted px-1 py-0.5">pnpm dev:web</code>, then open{" "}
        <strong>http://localhost:3000</strong>.
      </p>
    </main>
  );
}
