import Link from "next/link";
import { SettingsPrivacyClient } from "./settings-privacy-client";

export default function SettingsPrivacyPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/settings" className="text-sm text-muted-foreground hover:text-foreground">
          ← Settings
        </Link>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-foreground">Privacy</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Control project visibility, leaderboard display, and messaging.
        </p>
      </div>
      <SettingsPrivacyClient />
    </div>
  );
}
