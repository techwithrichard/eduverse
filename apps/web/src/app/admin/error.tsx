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

  return (
    <div className="flex flex-col items-center justify-center p-12">
      <h2 className="mb-2 text-lg font-semibold text-foreground">Something went wrong</h2>
      <p className="mb-4 text-sm text-muted-foreground">An error occurred in this section.</p>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/admin">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
