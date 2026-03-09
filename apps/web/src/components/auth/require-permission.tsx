"use client";

/**
 * requirePermission equivalent: wrapper that hides children or redirects if user lacks permission.
 */
import { usePermission } from "@/hooks/use-permission";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

interface RequirePermissionProps {
  action: string;
  resource: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export function RequirePermission({
  action,
  resource,
  children,
  fallback = null,
  redirectTo = "/login",
}: RequirePermissionProps) {
  const { can, status, user } = usePermission();
  const router = useRouter();
  const allowed = user ? can(action, resource) : false;

  useEffect(() => {
    if (status === "unauthenticated" && redirectTo) {
      router.replace(redirectTo);
    }
  }, [status, redirectTo, router]);

  if (status === "loading") return <>{fallback}</>;
  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}

const LOADING_TIMEOUT_MS = 8000;

/**
 * Wrapper that requires School Admin role (for admin layout or pages).
 */
export function RequireAdmin({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { canAccessAdmin, status } = usePermission();
  const router = useRouter();
  const [loadingTimedOut, setLoadingTimedOut] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && !canAccessAdmin) router.replace("/dashboard");
  }, [status, canAccessAdmin, router]);

  useEffect(() => {
    if (status !== "loading") return;
    const t = setTimeout(() => setLoadingTimedOut(true), LOADING_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [status]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
          {loadingTimedOut && (
            <p className="mt-4 text-sm text-muted-foreground">
              Taking too long?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Sign in again
              </Link>
            </p>
          )}
        </div>
      </div>
    );
  }
  if (status !== "authenticated" || !canAccessAdmin) return <>{fallback ?? null}</>;
  return <>{children}</>;
}

/**
 * Wrapper that requires Teacher or School Admin (for teacher layout / assignments).
 */
export function RequireTeacherOrAdmin({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { canAccessTeacher, status } = usePermission();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    else if (status === "authenticated" && !canAccessTeacher) router.replace("/dashboard");
  }, [status, canAccessTeacher, router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }
  if (status !== "authenticated" || !canAccessTeacher) return <>{fallback ?? null}</>;
  return <>{children}</>;
}
