/**
 * tRPC context: created per request, provides Prisma.
 */
import type * as trpcExpress from "@trpc/server/adapters/express";
import type { PrismaClient } from "@eduverse/database";
import { prisma } from "@eduverse/database";

export function createTrpcContext(opts: trpcExpress.CreateExpressContextOptions): { prisma: PrismaClient } {
  return { prisma };
}

export type Context = Awaited<ReturnType<typeof createTrpcContext>>;
