import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }
  return <>{children}</>;
}
