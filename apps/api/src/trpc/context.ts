/**
 * tRPC context: created per request, provides Prisma and optional auth from JWT.
 */
import type * as trpcExpress from "@trpc/server/adapters/express";
import type { PrismaClient } from "@eduverse/database";
import { prisma } from "@eduverse/database";
import { extractToken } from "../auth/jwt.js";

export type TrpcContext = {
  prisma: PrismaClient;
  userId?: string;
  institutionId?: string;
};

export async function createTrpcContext(opts: trpcExpress.CreateExpressContextOptions): Promise<TrpcContext> {
  const ctx: TrpcContext = { prisma };
  const token = extractToken(opts.req);
  if (!token) return ctx;
  try {
    const { verifyApiToken } = await import("../auth/jwt.js");
    const payload = await verifyApiToken(token);
    ctx.userId = payload.id;
    ctx.institutionId = payload.institutionId;
  } catch {
    // invalid token
  }
  return ctx;
}

export type Context = Awaited<ReturnType<typeof createTrpcContext>>;
