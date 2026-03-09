"use client";

import { signOut } from "next-auth/react";

type Props = {
  className?: string;
  children: React.ReactNode;
  callbackUrl?: string;
};

/**
 * Signs out via NextAuth and redirects. Use instead of Link to /api/auth/signout
 * so the client session clears and redirect happens correctly.
 */
function safeCallbackUrl(url: string): string {
  return url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

export function SignOutButton({ className, children, callbackUrl = "/login" }: Props) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => signOut({ callbackUrl: safeCallbackUrl(callbackUrl) })}
    >
      {children}
    </button>
  );
}
