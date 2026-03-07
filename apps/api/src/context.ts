/**
 * GraphQL context: Prisma and optional authenticated user.
 */
import type { PrismaClient } from "@eduverse/database";

export interface GraphQLContext {
  prisma: PrismaClient;
  userId?: string;
  institutionId?: string;
}

export function createContext(prisma: PrismaClient): GraphQLContext {
  return { prisma };
}
