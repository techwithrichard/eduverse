"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const isChunkLoad = error?.name === "ChunkLoadError" || String(error?.message).includes("Loading chunk");

  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <h2 className="mb-2 text-lg font-semibold text-foreground">Something went wrong</h2>
      <p className="mb-4 max-w-md text-sm text-muted-foreground">
        {isChunkLoad
          ? "A page chunk failed to load (often after a deploy or cache change). Do a full refresh (Ctrl+Shift+R or Cmd+Shift+R) or restart the dev server with a clean cache: from repo root run pnpm run clean in apps/web then pnpm dev:web."
          : "An error occurred in this section."}
      </p>
      <div className="flex gap-3">
        <Button onClick={() => window.location.reload()}>Full refresh</Button>
        <Button variant="outline" onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/admin/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
