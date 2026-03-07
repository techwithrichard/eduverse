import { RequireAdmin } from "@/components/auth/require-permission";
import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAdmin>
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-border bg-card px-4 py-3">
          <nav className="flex items-center gap-4">
            <a href="/admin" className="font-semibold text-foreground">
              Eduverse Admin
            </a>
            <a href="/admin/roles" className="text-sm text-muted-foreground hover:text-foreground">
              Roles
            </a>
            <a href="/admin/users" className="text-sm text-muted-foreground hover:text-foreground">
              Users
            </a>
            <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
              Back to app
            </a>
          </nav>
        </header>
        <main className="flex-1 p-4">{children}</main>
      </div>
    </RequireAdmin>
  );
}
