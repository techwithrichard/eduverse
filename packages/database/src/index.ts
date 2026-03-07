/**
 * Eduverse Database - Prisma client singleton with soft-delete middleware.
 * Use this client to avoid multiple instances in dev (hot reload).
 */

import { PrismaClient } from "@prisma/client";
import type { UserStatus } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

  // Soft-delete middleware: User delete → set status to ARCHIVED (requirements: soft delete)
  client.$use(async (params, next) => {
    if (params.model === "User" && (params.action === "delete" || params.action === "deleteMany")) {
      if (params.action === "delete") {
        const result = await client.user.update({
          where: params.args.where,
          data: { status: "ARCHIVED" as UserStatus },
        });
        return result;
      }
      if (params.action === "deleteMany") {
        const result = await client.user.updateMany({
          where: params.args.where ?? {},
          data: { status: "ARCHIVED" as UserStatus },
        });
        return result;
      }
    }
    return next(params);
  });

  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient };
export * from "@prisma/client";
