/**
 * Route protection middleware (requirements: permission-based).
 * Protects /admin/*, /learn/*, /competitions/*. Uses getToken (Edge-compatible).
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (path.startsWith("/admin")) {
    if (!token) {
      const signIn = new URL("/login", req.url);
      signIn.searchParams.set("callbackUrl", req.nextUrl.pathname);
      return NextResponse.redirect(signIn);
    }
    const roleNames = (token.roleNames as string[]) ?? [];
    const isAdmin = roleNames.includes("School Admin");
    if (!isAdmin) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  if (path.startsWith("/learn") || path.startsWith("/competitions") || path.startsWith("/family") || path.startsWith("/settings")) {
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
  matcher: ["/admin/:path*", "/learn/:path*", "/competitions/:path*", "/family/:path*", "/settings/:path*"],
};
