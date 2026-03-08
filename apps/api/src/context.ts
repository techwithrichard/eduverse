/**
 * GraphQL context: Prisma and optional authenticated user from JWT.
 * If Authorization Bearer token is present and valid, userId and institutionId are set.
 * Resolvers must check ctx.userId for sensitive operations.
 */
import type { IncomingMessage } from "http";
import type { PrismaClient } from "@eduverse/database";
import { extractToken } from "./auth/jwt.js";

export interface GraphQLContext {
  prisma: PrismaClient;
  userId?: string;
  institutionId?: string;
}

export async function createContext(
  prisma: PrismaClient,
  req?: IncomingMessage & { query?: Record<string, string | string[]> }
): Promise<GraphQLContext> {
  const ctx: GraphQLContext = { prisma };
  if (!req) return ctx;
  const token = extractToken({ headers: req.headers as Record<string, string>, query: req.query });
  if (!token) return ctx;
  try {
    const { verifyApiToken } = await import("./auth/jwt.js");
    const payload = await verifyApiToken(token);
    ctx.userId = payload.id;
    ctx.institutionId = payload.institutionId;
  } catch {
    // Invalid or expired token — leave ctx without user
  }
  return ctx;
}
