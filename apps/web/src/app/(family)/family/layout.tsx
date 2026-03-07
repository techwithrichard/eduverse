import { redirect } from "next/navigation";
import { FamilyHeaderClient } from "@/components/family/family-header-client";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function FamilyLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  const name =
    [session.user.profile?.firstName, session.user.profile?.lastName].filter(Boolean).join(" ") ||
    session.user.email ||
    "Family";

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/80 to-background dark:from-amber-950/20 dark:to-background">
      <FamilyHeaderClient name={name} />
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
