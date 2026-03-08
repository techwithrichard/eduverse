/**
 * tRPC users router: type-safe user list and byId. Requires auth; scoped to caller's institution.
 */
import { z } from "zod";
import type { Prisma } from "@eduverse/database";
import { router, protectedProcedure } from "../trpc.js";

export const usersRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        role: z.string().optional(),
        status: z.enum(["ACTIVE", "PENDING", "SUSPENDED", "ARCHIVED"]).optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const where: Prisma.UserWhereInput = {
        institutionId: ctx.institutionId,
      };
      if (input.role)
        where.userRoles = { some: { role: { name: input.role } } };
      if (input.status) where.status = input.status;
      if (input.search)
        where.email = { contains: input.search, mode: "insensitive" };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.user.findMany({
          where,
          orderBy: { id: "asc" },
          take: input.limit + 1,
          cursor: input.cursor ? { id: input.cursor } : undefined,
          skip: input.cursor ? 1 : 0,
        }),
        ctx.prisma.user.count({ where }),
      ]);
      const hasMore = items.length > input.limit;
      const nodes = hasMore ? items.slice(0, input.limit) : items;
      const nextCursor = hasMore ? nodes[nodes.length - 1]?.id : undefined;
      return { nodes, nextCursor, totalCount };
    }),

  byId: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const u = await ctx.prisma.user.findUnique({
        where: { id: input },
        include: { userRoles: { include: { role: true } } },
      });
      return u?.institutionId === ctx.institutionId ? u : null;
    }),
});
