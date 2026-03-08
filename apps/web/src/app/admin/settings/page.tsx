import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { SettingsClient } from "./settings-client";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }
  const { tab } = await searchParams;
  const validTabs = ["general", "email", "integrations", "security", "features", "lms-sis", "compliance"];
  const initialTab = tab && validTabs.includes(tab) ? tab : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">System settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Institution branding, email (SMTP), API keys, integrations (LMS/SIS), security, features, and compliance. All values are saved per institution.
        </p>
      </div>
      <SettingsClient initialTab={initialTab} />
    </div>
  );
}
