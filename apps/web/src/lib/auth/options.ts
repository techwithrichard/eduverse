/**
 * NextAuth options: credentials provider + JWT strategy (requirements Section 3, Prompt 2).
 */
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@eduverse/database";
import { getEffectivePermissions } from "./permissions";
import type { Permission } from "@/types/auth";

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
        if (!credentials?.email || !credentials?.password) return null;
        const slug = (credentials.institutionSlug as string)?.trim() || "demo-eduverse";

        const institution = await prisma.institution.findUnique({
          where: { slug },
          select: { id: true, slug: true },
        });
        if (!institution) return null;

        const user = await prisma.user.findUnique({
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
        if (!user || user.status === "ARCHIVED") return null;

        const password = user.password;
        if (!password) return null;
        const ok = await compare(credentials.password, password);
        if (!ok) return null;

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
  secret: process.env.NEXTAUTH_SECRET,
};
