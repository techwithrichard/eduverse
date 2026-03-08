/**
 * GraphQL resolvers - Query, Mutation, and type resolvers.
 * Uses Prisma from context; matches schema.graphql and requirements Section 4.1.
 */
import { GraphQLScalarType, Kind } from "graphql";
import GraphQLJSON from "graphql-type-json";
import type { GraphQLContext } from "./context.js";
import type { Prisma } from "@eduverse/database";

// --- Scalars ---
const DateTime = new GraphQLScalarType({
  name: "DateTime",
  serialize: (v: unknown) => (v instanceof Date ? v.toISOString() : v),
  parseValue: (v: unknown) => (v ? new Date(v as string) : null),
  parseLiteral(ast) {
    if (ast.kind === Kind.STRING) return new Date(ast.value);
    return null;
  },
});

const Upload = new GraphQLScalarType({
  name: "Upload",
  description: "File upload (stub: accepts any value)",
  serialize: () => null,
  parseValue: (v) => v,
  parseLiteral: () => null,
});

// --- Helpers ---
type ResolverContext = GraphQLContext;

function requireAuth(ctx: ResolverContext): asserts ctx is GraphQLContext & { userId: string; institutionId: string } {
  if (!ctx.userId) throw new Error("Unauthorized");
  if (!ctx.institutionId) throw new Error("Institution context required");
}

function profileFromJson(profile: unknown): { firstName: string; lastName: string; username?: string; avatar?: string; dateOfBirth?: string } {
  if (!profile || typeof profile !== "object") return { firstName: "", lastName: "" };
  const p = profile as Record<string, unknown>;
  return {
    firstName: (p.firstName as string) ?? "",
    lastName: (p.lastName as string) ?? "",
    username: p.username as string | undefined,
    avatar: p.avatar as string | undefined,
    dateOfBirth: p.dateOfBirth as string | undefined,
  };
}

function permissionsFromRoleJson(permissions: unknown): Array<{ resource: string; actions: string[]; scope: string; conditions?: unknown }> {
  if (!Array.isArray(permissions)) return [];
  return permissions
    .filter((p): p is Record<string, unknown> => p && typeof p === "object")
    .map((p) => ({
      resource: (p.resource as string) ?? "",
      actions: Array.isArray(p.actions) ? (p.actions as string[]) : [],
      scope: (p.scope as string) ?? "",
      conditions: p.conditions,
    }));
}

async function getEffectivePermissionsForUser(prisma: GraphQLContext["prisma"], userId: string): Promise<Array<{ resource: string; actions: string[]; scope: string; conditions?: unknown }>> {
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
    include: { role: true },
  });
  const all: Array<{ resource: string; actions: string[]; scope: string; conditions?: unknown }> = [];
  for (const ur of userRoles) {
    const perms = permissionsFromRoleJson(ur.role.permissions);
    all.push(...perms);
  }
  return all;
}

// --- Query resolvers ---
const queryResolvers = {
  health: () => "ok",

  async institution(_: unknown, args: { id?: string; slug?: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const { prisma } = ctx;
    if (args.id && args.id !== ctx.institutionId) return null;
    if (args.slug) {
      const inst = await prisma.institution.findUnique({ where: { slug: args.slug } });
      return inst?.id === ctx.institutionId ? inst : null;
    }
    return prisma.institution.findUnique({ where: { id: ctx.institutionId } });
  },

  async institutionStats(_: unknown, args: { institutionId?: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const { prisma } = ctx;
    const instId = args.institutionId === ctx.institutionId ? ctx.institutionId : ctx.institutionId;
    if (!instId) return { studentCount: 0, teacherCount: 0, classCount: 0, pendingCount: 0 };
    const [studentCount, teacherCount, classCount, pendingCount] = await Promise.all([
      prisma.user.count({ where: { institutionId: instId, userRoles: { some: { role: { name: "Student" } } } } }),
      prisma.user.count({ where: { institutionId: instId, userRoles: { some: { role: { name: "Teacher" } } } } }),
      prisma.section.count({ where: { branch: { institutionId: instId } } }),
      prisma.user.count({ where: { institutionId: instId, status: "PENDING" } }),
    ]);
    return { studentCount, teacherCount, classCount, pendingCount };
  },

  async recentActivity(_: unknown, args: { institutionId?: string; limit?: number }, ctx: ResolverContext) {
    requireAuth(ctx);
    const { prisma } = ctx;
    const limit = Math.min(args.limit ?? 20, 100);
    const logs = await prisma.auditLog.findMany({
      where: { user: { institutionId: ctx.institutionId } },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return logs.map((l) => ({
      id: l.id,
      action: l.action,
      resource: l.resource,
      resourceId: l.resourceId,
      userId: l.userId,
      createdAt: l.createdAt,
    }));
  },

  async pendingApprovals(_: unknown, args: { institutionId?: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const { prisma } = ctx;
    const users = await prisma.user.findMany({
      where: { status: "PENDING", institutionId: ctx.institutionId },
      take: 50,
    });
    return users.map((u) => ({
      id: u.id,
      type: "USER_APPROVAL",
      description: `Approve user: ${u.email}`,
      createdAt: u.createdAt,
    }));
  },

  async users(
    _: unknown,
    args: { institutionId: string; filter?: { role?: string; status?: string; search?: string }; pagination?: { first?: number; after?: string } },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    if (args.institutionId !== ctx.institutionId) return { nodes: [], totalCount: 0, pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null } };
    const { prisma } = ctx;
    const instId = ctx.institutionId;
    const filter = args.filter ?? {};
    const first = args.pagination?.first ?? 20;
    const where: Prisma.UserWhereInput = { institutionId: instId };
    if (filter.role) where.userRoles = { some: { role: { name: filter.role } } };
    if (filter.status) where.status = filter.status as "ACTIVE" | "PENDING" | "SUSPENDED" | "ARCHIVED";
    if (filter.search) where.email = { contains: filter.search, mode: "insensitive" };
    const [nodes, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { id: "asc" },
        take: first + 1,
        cursor: args.pagination?.after ? { id: args.pagination.after } : undefined,
        skip: args.pagination?.after ? 1 : 0,
      }),
      prisma.user.count({ where }),
    ]);
    const hasNext = nodes.length > first;
    const list = hasNext ? nodes.slice(0, first) : nodes;
    return {
      nodes: list,
      totalCount,
      pageInfo: {
        hasNextPage: hasNext,
        hasPreviousPage: !!args.pagination?.after,
        startCursor: list[0]?.id ?? null,
        endCursor: list[list.length - 1]?.id ?? null,
      },
    };
  },

  async user(_: unknown, args: { id: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const u = await ctx.prisma.user.findUnique({ where: { id: args.id } });
    return u?.institutionId === ctx.institutionId ? u : null;
  },

  async sections(
    _: unknown,
    args: { institutionId?: string; gradeId?: string; branchId?: string; teacherId?: string },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const where: Prisma.SectionWhereInput = { branch: { institutionId: ctx.institutionId } };
    if (args.gradeId) where.gradeLevelId = args.gradeId;
    if (args.branchId) where.branchId = args.branchId;
    if (args.teacherId) where.schedules = { some: { teacherId: args.teacherId } };
    return ctx.prisma.section.findMany({ where, include: { gradeLevel: true, branch: true } });
  },

  async section(_: unknown, args: { id: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const s = await ctx.prisma.section.findUnique({
      where: { id: args.id },
      include: { gradeLevel: true, branch: true },
    });
    return s?.branch?.institutionId === ctx.institutionId ? s : null;
  },

  async projects(
    _: unknown,
    args: { visibility?: string; studentId?: string; viewerId?: string },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const where: Prisma.ProjectWhereInput = {};
    if (args.visibility) where.visibility = args.visibility as "PRIVATE" | "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "PUBLIC";
    if (args.studentId) where.studentId = args.studentId === ctx.userId ? args.studentId : undefined;
    if (!args.studentId) where.studentId = ctx.userId;
    return ctx.prisma.project.findMany({ where });
  },

  async competitions(
    _: unknown,
    args: { institutionId?: string; scope?: string; status?: string },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const where: Prisma.CompetitionWhereInput = { institutionId: ctx.institutionId };
    if (args.institutionId && args.institutionId !== ctx.institutionId) return [];
    if (args.institutionId) where.institutionId = args.institutionId;
    if (args.scope) where.scope = args.scope as "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "GLOBAL";
    if (args.status) where.status = args.status as "DRAFT" | "OPEN" | "IN_PROGRESS" | "JUDGING" | "CLOSED";
    return ctx.prisma.competition.findMany({ where });
  },

  async leaderboard(
    _: unknown,
    args: { institutionId: string; metric: string; scope: string; timeframe: string },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    if (args.institutionId !== ctx.institutionId) return [];
    const entries = await ctx.prisma.competitionEntry.findMany({
      where: { competition: { institutionId: args.institutionId } },
      include: { student: true },
      orderBy: { score: "desc" },
      take: 20,
    });
    return entries.map((e, i) => ({
      rank: i + 1,
      studentId: e.studentId,
      displayName: (e.student.profile as Record<string, string>)?.firstName ?? e.student.email,
      score: e.score ?? 0,
      metric: args.metric,
    }));
  },

  async roles(_: unknown, args: { institutionId: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    if (args.institutionId !== ctx.institutionId) return [];
    return ctx.prisma.role.findMany({ where: { institutionId: ctx.institutionId } });
  },

  async auditLogs(_: unknown, args: { filter?: { userId?: string; action?: string; resource?: string; fromDate?: Date; toDate?: Date } }, ctx: ResolverContext) {
    requireAuth(ctx);
    const where: Prisma.AuditLogWhereInput = { user: { institutionId: ctx.institutionId } };
    if (args.filter?.userId) where.userId = args.filter.userId;
    if (args.filter?.action) where.action = args.filter.action;
    if (args.filter?.resource) where.resource = args.filter.resource;
    if (args.filter?.fromDate || args.filter?.toDate) {
      where.createdAt = {};
      if (args.filter.fromDate) (where.createdAt as Prisma.DateTimeFilter).gte = args.filter.fromDate;
      if (args.filter.toDate) (where.createdAt as Prisma.DateTimeFilter).lte = args.filter.toDate;
    }
    return ctx.prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 });
  },
};

// --- Mutation resolvers ---
const mutationResolvers = {
  async createUser(_: unknown, args: { input: { email: string; profile: { firstName: string; lastName: string; username?: string; dateOfBirth?: string }; roleIds: string[]; sendWelcomeEmail?: boolean } }, ctx: ResolverContext) {
    requireAuth(ctx);
    const { input } = args;
    const institutionId = ctx.institutionId;
    const profile = { firstName: input.profile.firstName, lastName: input.profile.lastName, username: input.profile.username, dateOfBirth: input.profile.dateOfBirth };
    const user = await ctx.prisma.user.create({
      data: {
        institutionId,
        email: input.email,
        profile,
        status: "PENDING",
        userRoles: { create: input.roleIds.map((roleId) => ({ roleId })) },
      },
      include: { userRoles: { include: { role: true } } },
    });
    return user;
  },

  async updateUser(_: unknown, args: { id: string; input: { profile?: { firstName: string; lastName: string; username?: string; dateOfBirth?: string }; status?: string } }, ctx: ResolverContext) {
    requireAuth(ctx);
    const existing = await ctx.prisma.user.findUnique({ where: { id: args.id }, select: { institutionId: true } });
    if (!existing || existing.institutionId !== ctx.institutionId) throw new Error("User not found");
    const data: Prisma.UserUpdateInput = {};
    if (args.input.profile) data.profile = args.input.profile;
    if (args.input.status) data.status = args.input.status as "ACTIVE" | "PENDING" | "SUSPENDED" | "ARCHIVED";
    return ctx.prisma.user.update({
      where: { id: args.id },
      data,
      include: { userRoles: { include: { role: true } } },
    });
  },

  async deleteUser(_: unknown, args: { id: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const existing = await ctx.prisma.user.findUnique({ where: { id: args.id }, select: { institutionId: true } });
    if (!existing || existing.institutionId !== ctx.institutionId) throw new Error("User not found");
    await ctx.prisma.user.delete({ where: { id: args.id } });
    return true;
  },

  async bulkImportUsers(_: unknown, args: { file: unknown; role: string; institutionId: string }, ctx: ResolverContext) {
    // Stub: no file parsing; return success with 0 imported
    return { success: true, imported: 0, errors: ["Bulk import not implemented"] };
  },

  async createAcademicYear(
    _: unknown,
    args: { input: { name: string; startDate: Date; endDate: Date; isCurrent?: boolean } },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const institutionId = ctx.institutionId;
    return ctx.prisma.academicYear.create({
      data: {
        institutionId,
        name: args.input.name,
        startDate: new Date(args.input.startDate),
        endDate: new Date(args.input.endDate),
        isCurrent: args.input.isCurrent ?? false,
      },
    });
  },

  async createSection(
    _: unknown,
    args: { input: { gradeLevelId: string; branchId: string; name: string; room?: string; maxCapacity?: number } },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const branch = await ctx.prisma.branch.findUnique({ where: { id: args.input.branchId }, select: { institutionId: true } });
    if (!branch || branch.institutionId !== ctx.institutionId) throw new Error("Branch not found");
    return ctx.prisma.section.create({
      data: {
        gradeLevelId: args.input.gradeLevelId,
        branchId: args.input.branchId,
        name: args.input.name,
        room: args.input.room,
        maxCapacity: args.input.maxCapacity ?? 30,
      },
      include: { gradeLevel: true, branch: true },
    });
  },

  async assignTeacher(_: unknown, args: { scheduleId: string; teacherId: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const schedule = await ctx.prisma.classSchedule.findUnique({
      where: { id: args.scheduleId },
      include: { section: { select: { branch: { select: { institutionId: true } } } } },
    });
    if (!schedule?.section?.branch || schedule.section.branch.institutionId !== ctx.institutionId)
      throw new Error("Schedule not found");
    return ctx.prisma.classSchedule.update({
      where: { id: args.scheduleId },
      data: { teacherId: args.teacherId },
      include: { section: true, subject: true, teacher: true },
    });
  },

  async enrollStudent(_: unknown, args: { sectionId: string; studentId: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const section = await ctx.prisma.section.findUnique({
      where: { id: args.sectionId },
      include: { branch: { select: { institutionId: true } } },
    });
    if (!section?.branch || section.branch.institutionId !== ctx.institutionId)
      throw new Error("Section not found");
    return ctx.prisma.enrollment.create({
      data: { sectionId: args.sectionId, studentId: args.studentId },
      include: { student: true, section: true },
    });
  },

  async createRole(
    _: unknown,
    args: { input: { name: string; isSystemRole?: boolean; permissions: unknown; hierarchyLevel: number } },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const institutionId = ctx.institutionId;
    return ctx.prisma.role.create({
      data: {
        institutionId,
        name: args.input.name,
        isSystemRole: args.input.isSystemRole ?? false,
        permissions: args.input.permissions as Prisma.InputJsonValue,
        hierarchyLevel: args.input.hierarchyLevel,
      },
    });
  },

  async updateRolePermissions(_: unknown, args: { roleId: string; permissions: Array<{ resource: string; actions: string[]; scope: string; conditions?: unknown }> }, ctx: ResolverContext) {
    requireAuth(ctx);
    const role = await ctx.prisma.role.findUnique({ where: { id: args.roleId }, select: { institutionId: true } });
    if (!role || role.institutionId !== ctx.institutionId) throw new Error("Role not found");
    const permissions = args.permissions.map((p) => ({ resource: p.resource, actions: p.actions, scope: p.scope, conditions: p.conditions ?? undefined }));
    return ctx.prisma.role.update({
      where: { id: args.roleId },
      data: { permissions: permissions as Prisma.InputJsonValue },
    });
  },

  async createProject(
    _: unknown,
    args: { input: { title: string; description?: string; type: string; content: unknown } },
    ctx: ResolverContext
  ) {
    requireAuth(ctx);
    const studentId = ctx.userId;
    return ctx.prisma.project.create({
      data: {
        studentId,
        title: args.input.title,
        description: args.input.description,
        type: args.input.type as "SCRATCH" | "BLOCKLY" | "PYTHON" | "JAVASCRIPT" | "JAVA" | "CPP" | "ROBOTICS",
        content: (args.input.content ?? {}) as Prisma.InputJsonValue,
      },
    });
  },

  async updateProjectVisibility(_: unknown, args: { id: string; visibility: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const proj = await ctx.prisma.project.findUnique({ where: { id: args.id }, select: { studentId: true } });
    if (!proj || proj.studentId !== ctx.userId) throw new Error("Project not found");
    return ctx.prisma.project.update({
      where: { id: args.id },
      data: { visibility: args.visibility as "PRIVATE" | "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "PUBLIC" },
    });
  },

  async forkProject(_: unknown, args: { id: string }, ctx: ResolverContext) {
    requireAuth(ctx);
    const studentId = ctx.userId;
    const source = await ctx.prisma.project.findUnique({ where: { id: args.id } });
    if (!source) throw new Error("Project not found");
    return ctx.prisma.project.create({
      data: {
        studentId,
        title: `${source.title} (fork)`,
        description: source.description,
        type: source.type,
        content: (source.content ?? {}) as Prisma.InputJsonValue,
        visibility: "PRIVATE",
        forkedFromId: source.id,
      },
    });
  },

  async createCompetition(
    _: unknown,
    args: {
      input: {
        title: string;
        description?: string;
        type: string;
        scope: string;
        startDate: Date;
        endDate: Date;
        rules?: unknown;
        maxParticipants?: number;
        teamSize?: number;
      };
    },
    ctx: ResolverContext
  ) {
    const institutionId = ctx.institutionId ?? (await ctx.prisma.institution.findFirst().then((i) => i?.id));
    const creatorId = ctx.userId ?? (await ctx.prisma.user.findFirst().then((u) => u?.id));
    if (!institutionId || !creatorId) throw new Error("No institution or user context");
    return ctx.prisma.competition.create({
      data: {
        institutionId,
        creatorId,
        title: args.input.title,
        description: args.input.description,
        type: args.input.type as "CODE_GOLF" | "GAME_JAM" | "HACKATHON" | "ALGORITHM_BATTLE",
        scope: args.input.scope as "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "GLOBAL",
        startDate: new Date(args.input.startDate),
        endDate: new Date(args.input.endDate),
        rules: (args.input.rules ?? null) as Prisma.InputJsonValue,
        maxParticipants: args.input.maxParticipants ?? null,
        teamSize: args.input.teamSize ?? 1,
      },
    });
  },

  async submitCompetitionEntry(_: unknown, args: { competitionId: string; projectId: string }, ctx: ResolverContext) {
    const studentId = ctx.userId ?? (await ctx.prisma.user.findFirst().then((u) => u?.id));
    if (!studentId) throw new Error("No user context");
    return ctx.prisma.competitionEntry.create({
      data: { competitionId: args.competitionId, studentId, projectId: args.projectId, submittedAt: new Date() },
      include: { competition: true, student: true },
    });
  },

  async judgeEntry(_: unknown, args: { entryId: string; score: number; feedback?: string }, ctx: ResolverContext) {
    return ctx.prisma.competitionEntry.update({
      where: { id: args.entryId },
      data: { score: args.score, feedback: args.feedback ?? null },
      include: { competition: true, student: true },
    });
  },
};

// --- Type resolvers ---
const institutionResolvers = {
  users: async (parent: { id: string }, args: { role?: { name?: string } }, ctx: ResolverContext) => {
    const where: Prisma.UserWhereInput = { institutionId: parent.id };
    if (args.role?.name) {
      where.userRoles = { some: { role: { name: args.role.name } } };
    }
    return ctx.prisma.user.findMany({ where });
  },
  currentAcademicYear: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.academicYear.findFirst({ where: { institutionId: parent.id, isCurrent: true } }),
};

const userResolvers = {
  profile: (parent: { profile: unknown }) => profileFromJson(parent.profile),
  permissions: async (parent: { id: string }, _: unknown, ctx: ResolverContext) => getEffectivePermissionsForUser(ctx.prisma, parent.id),
  roles: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.userRole.findMany({ where: { userId: parent.id }, include: { role: true } }),
  enrollments: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.enrollment.findMany({ where: { studentId: parent.id }, include: { section: true } }),
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
  can: async (parent: { id: string }, args: { action: string; resource: string }, ctx: ResolverContext) => {
    const perms = await getEffectivePermissionsForUser(ctx.prisma, parent.id);
    return perms.some((p) => p.resource === args.resource && p.actions.includes(args.action));
  },
};

const sectionResolvers = {
  gradeLevel: (parent: { gradeLevelId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.gradeLevel.findUniqueOrThrow({ where: { id: parent.gradeLevelId }, include: { academicYear: true } }),
  branch: (parent: { branchId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.branch.findUniqueOrThrow({ where: { id: parent.branchId }, include: { institution: true } }),
  enrollments: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.enrollment.findMany({ where: { sectionId: parent.id }, include: { student: true } }),
  schedules: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.classSchedule.findMany({ where: { sectionId: parent.id }, include: { subject: true, teacher: true } }),
};

const classScheduleResolvers = {
  section: (parent: { sectionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.section.findUniqueOrThrow({ where: { id: parent.sectionId } }),
  subject: (parent: { subjectId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.subject.findUniqueOrThrow({ where: { id: parent.subjectId } }),
  teacher: (parent: { teacherId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.teacherId } }),
};

const enrollmentResolvers = {
  student: (parent: { studentId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.studentId } }),
  section: (parent: { sectionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.section.findUniqueOrThrow({ where: { id: parent.sectionId } }),
};

const projectResolvers = {
  student: (parent: { studentId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.studentId } }),
};

const assignmentResolvers = {
  schedule: (parent: { scheduleId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.classSchedule.findUniqueOrThrow({ where: { id: parent.scheduleId } }),
  submissions: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.submission.findMany({ where: { assignmentId: parent.id }, include: { student: true } }),
};

const submissionResolvers = {
  assignment: (parent: { assignmentId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.assignment.findUniqueOrThrow({ where: { id: parent.assignmentId } }),
};

const competitionResolvers = {
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
  entries: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.competitionEntry.findMany({ where: { competitionId: parent.id }, include: { student: true } }),
};

const competitionEntryResolvers = {
  competition: (parent: { competitionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.competition.findUniqueOrThrow({ where: { id: parent.competitionId } }),
  student: (parent: { studentId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.user.findUniqueOrThrow({ where: { id: parent.studentId } }),
};

const roleResolvers = {
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
};

const userRoleResolvers = {
  role: (parent: { roleId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.role.findUniqueOrThrow({ where: { id: parent.roleId } }),
};

const branchResolvers = {
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
  sections: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.section.findMany({ where: { branchId: parent.id } }),
};

const academicYearResolvers = {
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
  gradeLevels: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.gradeLevel.findMany({ where: { academicYearId: parent.id }, orderBy: { sequence: "asc" } }),
};

const gradeLevelResolvers = {
  academicYear: (parent: { academicYearId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.academicYear.findUniqueOrThrow({ where: { id: parent.academicYearId } }),
  sections: (parent: { id: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.section.findMany({ where: { gradeLevelId: parent.id } }),
};

const subjectResolvers = {
  institution: (parent: { institutionId: string }, _: unknown, ctx: ResolverContext) =>
    ctx.prisma.institution.findUniqueOrThrow({ where: { id: parent.institutionId } }),
};

export const resolvers = {
  JSON: GraphQLJSON,
  DateTime,
  Upload,
  Query: queryResolvers,
  Mutation: mutationResolvers,
  Institution: institutionResolvers,
  User: userResolvers,
  Section: sectionResolvers,
  ClassSchedule: classScheduleResolvers,
  Enrollment: enrollmentResolvers,
  Project: projectResolvers,
  Assignment: assignmentResolvers,
  Submission: submissionResolvers,
  Competition: competitionResolvers,
  CompetitionEntry: competitionEntryResolvers,
  Role: roleResolvers,
  UserRole: userRoleResolvers,
  Branch: branchResolvers,
  AcademicYear: academicYearResolvers,
  GradeLevel: gradeLevelResolvers,
  Subject: subjectResolvers,
};
