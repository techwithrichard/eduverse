/**
 * Route protection middleware (requirements: permission-based).
 * Protects /admin/*, /learn/*, /competitions/*. Uses getToken (Edge-compatible).
 * Rate limits login (POST /api/auth/callback/credentials) by IP.
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// In-memory rate limit (per-instance). Use Upstash Redis or similar in production for multi-instance.
const LOGIN_RATE_LIMIT = { windowMs: 15 * 60 * 1000, max: 10 };
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  let entry = loginAttempts.get(ip);
  if (!entry) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_RATE_LIMIT.windowMs });
    return false;
  }
  if (now >= entry.resetAt) {
    entry = { count: 1, resetAt: now + LOGIN_RATE_LIMIT.windowMs };
    loginAttempts.set(ip, entry);
    return false;
  }
  entry.count++;
  if (entry.count > LOGIN_RATE_LIMIT.max) return true;
  return false;
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (path === "/api/auth/callback/credentials" && req.method === "POST") {
    const ip = getClientIp(req);
    if (isLoginRateLimited(ip)) {
      return NextResponse.json({ error: "Too many login attempts. Try again in 15 minutes." }, { status: 429 });
    }
  }

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (path.startsWith("/dashboard") || path.startsWith("/admin")) {
    if (!token) {
      const signIn = new URL("/login", req.url);
      signIn.searchParams.set("callbackUrl", req.nextUrl.pathname);
      return NextResponse.redirect(signIn);
    }
    if (path.startsWith("/admin")) {
      const roleNames = (token.roleNames as string[]) ?? [];
      const isAdmin = roleNames.includes("School Admin");
      if (!isAdmin) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }
    return NextResponse.next();
  }

  if (path.startsWith("/teacher") || path.startsWith("/learn") || path.startsWith("/competitions") || path.startsWith("/family") || path.startsWith("/settings")) {
    if (!token) {
      const signIn = new URL("/login", req.url);
      signIn.searchParams.set("callbackUrl", req.nextUrl.pathname);
      return NextResponse.redirect(signIn);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/admin/:path*",
    "/teacher/:path*",
    "/learn/:path*",
    "/competitions/:path*",
    "/family/:path*",
    "/settings/:path*",
    "/api/auth/callback/credentials",
  ],
};
