/**
 * tRPC institution router: type-safe institution stats and lookup. Requires auth; scoped to caller's institution.
 */
import { z } from "zod";
import { router, protectedProcedure } from "../trpc.js";

export const institutionRouter = router({
  stats: protectedProcedure
    .query(async ({ ctx }) => {
      const instId = ctx.institutionId;
      const [studentCount, teacherCount, classCount, pendingCount] = await Promise.all([
        ctx.prisma.user.count({
          where: {
            institutionId: instId,
            userRoles: { some: { role: { name: "Student" } } },
          },
        }),
        ctx.prisma.user.count({
          where: {
            institutionId: instId,
            userRoles: { some: { role: { name: "Teacher" } } },
          },
        }),
        ctx.prisma.section.count({
          where: { branch: { institutionId: instId } },
        }),
        ctx.prisma.user.count({
          where: { institutionId: instId, status: "PENDING" },
        }),
      ]);
      return { studentCount, teacherCount, classCount, pendingCount };
    }),

  bySlug: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const inst = await ctx.prisma.institution.findUnique({ where: { slug: input } });
      return inst?.id === ctx.institutionId ? inst : null;
    }),

  byId: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const inst = await ctx.prisma.institution.findUnique({ where: { id: input } });
      return inst?.id === ctx.institutionId ? inst : null;
    }),
});
