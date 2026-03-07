import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export default function SettingsPreferencesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/settings" className="text-sm text-muted-foreground hover:text-foreground">
          ← Settings
        </Link>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-foreground">Preferences</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          App appearance and notification preferences.
        </p>
      </div>
      <div className="max-w-md space-y-6 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Theme</p>
            <p className="text-sm text-muted-foreground">Light, dark, or system</p>
          </div>
          <ThemeToggle />
        </div>
        <p className="text-sm text-muted-foreground">
          Notification preferences are managed per event in the notification bell. More options may be added here later.
        </p>
      </div>
    </div>
  );
}
