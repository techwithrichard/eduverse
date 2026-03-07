import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  const name = [session.user.profile?.firstName, session.user.profile?.lastName].filter(Boolean).join(" ") || session.user.email;
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-foreground">Dashboard</h1>
      <p className="text-muted-foreground">
        Welcome, {name}. You have access to admin features.
      </p>
      <ul className="mt-4 list-inside list-disc text-sm">
        <li><a href="/admin/roles" className="text-primary hover:underline">Role management</a> — permission matrix</li>
        <li><a href="/admin/users" className="text-primary hover:underline">Users</a> — table with role assignment</li>
      </ul>
    </div>
  );
}
