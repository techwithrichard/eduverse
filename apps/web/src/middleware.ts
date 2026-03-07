/**
 * Route protection middleware (requirements: permission-based).
 * Protects /admin/* for users with admin permission; redirects unauthenticated to /login.
 */
import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/login" },
  callbacks: {
    authorized: ({ token, req }) => {
      const path = req.nextUrl.pathname;
      if (path.startsWith("/admin")) {
        if (!token) return false;
        const roleNames = (token.roleNames as string[]) ?? [];
        const isAdmin = roleNames.includes("School Admin");
        return isAdmin;
      }
      if (path.startsWith("/competitions")) {
        return !!token;
      }
      return true;
    },
  },
});

export const config = {
  matcher: ["/admin/:path*", "/learn/:path*", "/competitions/:path*"],
};
