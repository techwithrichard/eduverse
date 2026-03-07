import Link from "next/link";
import { SettingsProfileClient } from "./settings-profile-client";

export default function SettingsProfilePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/settings" className="text-sm text-muted-foreground hover:text-foreground">
          ← Settings
        </Link>
      </div>
      <div>
        <h1 className="text-xl font-semibold text-foreground">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Update your name and contact info.</p>
      </div>
      <SettingsProfileClient />
    </div>
  );
}
