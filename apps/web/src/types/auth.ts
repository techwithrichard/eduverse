/**
 * Auth types for NextAuth and RBAC (requirements Section 4: Permission, User).
 */
import type { DefaultSession } from "next-auth";

export interface Permission {
  resource: string;
  actions: string[];
  scope: string;
  conditions?: Record<string, unknown>;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  username?: string;
  avatar?: string;
  dateOfBirth?: string | null;
}

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      institutionId: string;
      institutionSlug: string;
      profile: UserProfile;
      roleNames: string[];
      permissions: Permission[];
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    institutionId: string;
    institutionSlug: string;
    profile: UserProfile;
    roleNames: string[];
    permissions: Permission[];
  }
}
