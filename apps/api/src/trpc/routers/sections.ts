/**
 * tRPC sections router: type-safe sections list and byId. Requires auth; scoped to caller's institution.
 */
import { z } from "zod";
import type { Prisma } from "@eduverse/database";
import { router, protectedProcedure } from "../trpc.js";

export const sectionsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        gradeId: z.string().optional(),
        branchId: z.string().optional(),
        teacherId: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const where: Prisma.SectionWhereInput = { branch: { institutionId: ctx.institutionId } };
      if (input?.gradeId) where.gradeLevelId = input.gradeId;
      if (input?.branchId) where.branchId = input.branchId;
      if (input?.teacherId)
        where.schedules = { some: { teacherId: input.teacherId } };
      return ctx.prisma.section.findMany({
        where,
        include: { gradeLevel: true, branch: true },
      });
    }),

  byId: protectedProcedure
    .input(z.string())
    .query(async ({ ctx, input }) => {
      const s = await ctx.prisma.section.findUnique({
        where: { id: input },
        include: { gradeLevel: true, branch: true, enrollments: true },
      });
      return s?.branch?.institutionId === ctx.institutionId ? s : null;
    }),
});
