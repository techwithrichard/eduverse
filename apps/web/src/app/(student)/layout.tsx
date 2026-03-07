import { redirect } from "next/navigation";
import { StudentHeader } from "@/components/student/student-header";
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
  const name =
    [session.user.profile?.firstName, session.user.profile?.lastName].filter(Boolean).join(" ") ||
    session.user.email ||
    "Student";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <StudentHeader name={name} />
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
