/**
 * tRPC institution router: type-safe institution stats and lookup.
 */
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";

export const institutionRouter = router({
  stats: publicProcedure
    .input(z.object({ institutionId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const instId =
        input?.institutionId ??
        (await ctx.prisma.institution.findFirst().then((i) => i?.id));
      if (!instId)
        return { studentCount: 0, teacherCount: 0, classCount: 0, pendingCount: 0 };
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

  bySlug: publicProcedure
    .input(z.string())
    .query(({ ctx, input }) =>
      ctx.prisma.institution.findUnique({ where: { slug: input } })
    ),

  byId: publicProcedure
    .input(z.string())
    .query(({ ctx, input }) =>
      ctx.prisma.institution.findUnique({ where: { id: input } })
    ),
});
