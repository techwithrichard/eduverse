"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@eduverse/ui";

export default function Error({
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
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="mb-2 text-xl font-semibold text-foreground">Something went wrong</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        An error occurred. You can try again or return home.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </main>
  );
}
