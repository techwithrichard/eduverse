import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { IntegrationsClient } from "./integrations-client";

export default async function AdminIntegrationsPage() {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Integrations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect to LMS, SIS, and other systems (Phase 4 stub). Configure API keys and webhooks when connectors are available.
        </p>
      </div>
      <IntegrationsClient />
    </div>
  );
}
