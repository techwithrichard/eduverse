"use client";

/**
 * Catches errors in the root layout. Must define its own <html> and <body>.
 * Without this, Next.js can show "missing required error components, refreshing...".
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "2rem", textAlign: "center" }}>
        <h1 style={{ marginBottom: "0.5rem" }}>Something went wrong</h1>
        <p style={{ color: "#666", marginBottom: "1.5rem" }}>
          An error occurred loading the app. You can try again or go home.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            padding: "0.5rem 1rem",
            marginRight: "0.5rem",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
        <a href="/" style={{ padding: "0.5rem 1rem" }}>
          Home
        </a>
      </body>
    </html>
  );
}
