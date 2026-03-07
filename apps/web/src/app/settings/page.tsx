import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile, privacy, and preferences.
        </p>
      </div>
      <nav className="flex flex-wrap gap-4">
        <Link
          href="/settings/profile"
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground hover:bg-accent"
        >
          Profile
        </Link>
        <Link
          href="/settings/privacy"
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground hover:bg-accent"
        >
          Privacy
        </Link>
        <Link
          href="/settings/preferences"
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground hover:bg-accent"
        >
          Preferences
        </Link>
      </nav>
    </div>
  );
}
