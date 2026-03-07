/**
 * Server-side auth: getSession and checkPermission for server components/actions.
 * getSession is cached per-request so layout + page don't double-fetch.
 */
import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "./options";
import { checkPermission as checkPerm } from "./permissions";
import type { PermissionContext } from "./permissions";

export const getSession = cache(async () => getServerSession(authOptions));

export async function requireSession() {
  const session = await getSession();
  if (!session?.user) throw new Error("Unauthorized");
  return session;
}

export async function checkPermission(
  resource: string,
  action: string,
  context?: PermissionContext & { userId?: string }
) {
  const session = await getSession();
  if (!session?.user?.permissions) return false;
  return checkPerm(
    session.user.permissions,
    resource,
    action,
    context ? { ...context, userId: context.userId ?? session.user.id } : { userId: session.user.id }
  );
}
