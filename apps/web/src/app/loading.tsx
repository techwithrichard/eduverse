/**
 * Root loading UI — shown while the root layout or page is loading.
 * Reduces "missing required error components" / blank screen during initial load.
 */
export default function RootLoading() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />
      <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
    </main>
  );
}
