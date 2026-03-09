/**
 * NextAuth options: credentials provider + JWT strategy (requirements Section 3, Prompt 2).
 */
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@eduverse/database";
import { getEffectivePermissions } from "./permissions";
import type { Permission } from "@/types/auth";

const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET;
if (process.env.NODE_ENV === "production" && (!NEXTAUTH_SECRET || NEXTAUTH_SECRET === "generate-with-openssl-rand-base64-32")) {
  throw new Error("NEXTAUTH_SECRET must be set to a strong random value in production (e.g. openssl rand -base64 32)");
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        institutionSlug: { label: "Institution", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required.");
        }
        const slug = (credentials.institutionSlug as string)?.trim() || "demo-eduverse";

        let institution: { id: string; slug: string } | null = null;
        try {
          institution = await prisma.institution.findUnique({
            where: { slug },
            select: { id: true, slug: true },
          });
        } catch (err) {
          console.error("Auth: database error looking up institution", err);
          throw new Error("Service temporarily unavailable. Please try again.");
        }
        if (!institution) {
          throw new Error("Institution not found. Check the institution slug (e.g. demo-eduverse).");
        }

        let user: Awaited<ReturnType<typeof prisma.user.findUnique<{
          where: { institutionId_email: { institutionId: string; email: string } };
          include: { userRoles: { include: { role: true } } };
        }>>> = null;
        try {
          user = await prisma.user.findUnique({
            where: {
              institutionId_email: {
                institutionId: institution.id,
                email: credentials.email.trim().toLowerCase(),
              },
            },
            include: {
              userRoles: {
                include: {
                  role: true,
                },
              },
            },
          });
        } catch (err) {
          console.error("Auth: database error looking up user", err);
          throw new Error("Service temporarily unavailable. Please try again.");
        }
        if (!user || user.status === "ARCHIVED") {
          throw new Error("No account found for this email and institution.");
        }

        const storedPassword = user.password;
        if (!storedPassword) {
          throw new Error("This account cannot sign in with a password. Contact your school.");
        }
        let ok = false;
        try {
          ok = await compare(credentials.password, storedPassword);
        } catch (err) {
          console.error("Auth: password compare error", err);
          throw new Error("Service temporarily unavailable. Please try again.");
        }
        if (!ok) {
          throw new Error("Wrong password. Try again or reset your password.");
        }

        const rolePermissionsJson = user.userRoles.flatMap((ur) => {
          const perms = ur.role.permissions as unknown;
          return Array.isArray(perms) ? perms : [];
        });
        const permissions = getEffectivePermissions(rolePermissionsJson);
        const profile = user.profile as { firstName?: string; lastName?: string; username?: string; avatar?: string; dateOfBirth?: string };
        const roleNames = user.userRoles.map((ur) => ur.role.name);

        return {
          id: user.id,
          email: user.email,
          name: [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || user.email,
          image: profile?.avatar ?? null,
          institutionId: institution.id,
          institutionSlug: institution.slug,
          profile: {
            firstName: profile?.firstName ?? "",
            lastName: profile?.lastName ?? "",
            username: profile?.username ?? undefined,
            avatar: profile?.avatar,
            dateOfBirth: profile?.dateOfBirth,
          },
          roleNames,
          permissions,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl + "/dashboard";
    },
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as {
          id: string;
          institutionId: string;
          institutionSlug: string;
          profile: { firstName: string; lastName: string; username?: string; avatar?: string; dateOfBirth?: string };
          roleNames: string[];
          permissions: Permission[];
        };
        token.id = u.id;
        token.institutionId = u.institutionId;
        token.institutionSlug = u.institutionSlug;
        token.profile = u.profile;
        token.roleNames = u.roleNames;
        token.permissions = u.permissions;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.institutionId = token.institutionId;
        session.user.institutionSlug = token.institutionSlug;
        session.user.profile = token.profile;
        session.user.roleNames = token.roleNames ?? [];
        session.user.permissions = token.permissions ?? [];
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: NEXTAUTH_SECRET,
  trustHost: true,
};
