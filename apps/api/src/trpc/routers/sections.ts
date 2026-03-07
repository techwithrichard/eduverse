/**
 * tRPC sections router: type-safe sections list and byId.
 */
import { z } from "zod";
import type { Prisma } from "@eduverse/database";
import { router, publicProcedure } from "../trpc.js";

export const sectionsRouter = router({
  list: publicProcedure
    .input(
      z.object({
        institutionId: z.string().optional(),
        gradeId: z.string().optional(),
        branchId: z.string().optional(),
        teacherId: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const where: Prisma.SectionWhereInput = {};
      if (input?.gradeId) where.gradeLevelId = input.gradeId;
      if (input?.branchId) where.branchId = input.branchId;
      if (input?.teacherId)
        where.schedules = { some: { teacherId: input.teacherId } };
      if (input?.institutionId)
        where.branch = { institutionId: input.institutionId };
      return ctx.prisma.section.findMany({
        where,
        include: { gradeLevel: true, branch: true },
      });
    }),

  byId: publicProcedure
    .input(z.string())
    .query(({ ctx, input }) =>
      ctx.prisma.section.findUnique({
        where: { id: input },
        include: { gradeLevel: true, branch: true, enrollments: true },
      })
    ),
});
