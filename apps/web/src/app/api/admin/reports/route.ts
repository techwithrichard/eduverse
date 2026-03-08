/**
 * GET /api/admin/reports?type=overview|users|academic|assignments|audit&format=json|csv
 * Optional: from=, to=, limit= (for audit). Returns report data for view or export.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const REPORT_TYPES = ["overview", "users", "academic", "assignments", "audit"] as const;
const MAX_AUDIT = 5000;
const MAX_TABLE = 2000;

function toCsv(rows: Record<string, unknown>[], headers: string[]): string {
  return [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = String((r as Record<string, string>)[h] ?? "");
          return v.includes(",") || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(",")
    ),
  ].join("\n");
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") ?? "overview";
  const format = searchParams.get("format") === "csv" ? "csv" : "json";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const limit = Math.min(Number(searchParams.get("limit")) || MAX_AUDIT, MAX_AUDIT);

  if (!REPORT_TYPES.includes(type as (typeof REPORT_TYPES)[number])) {
    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  }

  try {
    if (type === "overview") {
      const [students, teachers, sections, pending, enrollments, assignments, submissions] = await Promise.all([
        prisma.user.count({
          where: { institutionId, userRoles: { some: { role: { name: "Student" } } }, status: "ACTIVE" },
        }),
        prisma.user.count({
          where: { institutionId, userRoles: { some: { role: { name: "Teacher" } } }, status: "ACTIVE" },
        }),
        prisma.section.count({ where: { branch: { institutionId } } }),
        prisma.user.count({ where: { institutionId, status: "PENDING" } }),
        prisma.enrollment.count({ where: { status: "ACTIVE", section: { branch: { institutionId } } } }),
        prisma.assignment.count({
          where: { schedule: { section: { branch: { institutionId } } } },
        }),
        prisma.submission.count({
          where: { assignment: { schedule: { section: { branch: { institutionId } } } } },
        }),
      ]);
      const graded = await prisma.submission.count({
        where: {
          assignment: { schedule: { section: { branch: { institutionId } } } },
          status: { in: ["GRADED", "RETURNED"] },
        },
      });
      const data = {
        generatedAt: new Date().toISOString(),
        reportType: "overview",
        summary: {
          students,
          teachers,
          sections,
          pendingApprovals: pending,
          enrollments,
          assignments,
          submissions,
          gradedSubmissions: graded,
          submissionRate: assignments > 0 ? Math.round((submissions / (assignments * Math.max(students, 1))) * 100) : 0,
        },
        rows: [
          { metric: "Active students", value: students },
          { metric: "Active teachers", value: teachers },
          { metric: "Sections (classes)", value: sections },
          { metric: "Pending approvals", value: pending },
          { metric: "Active enrollments", value: enrollments },
          { metric: "Assignments", value: assignments },
          { metric: "Submissions", value: submissions },
          { metric: "Graded submissions", value: graded },
        ],
      };
      if (format === "csv") {
        const csv = toCsv(data.rows as Record<string, unknown>[], ["metric", "value"]);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="report-overview-${new Date().toISOString().slice(0, 10)}.csv"`,
          },
        });
      }
      return NextResponse.json(data);
    }

    if (type === "users") {
      const byRole = await prisma.userRole.groupBy({
        by: ["roleId"],
        _count: true,
        where: { user: { institutionId } },
      });
      const roleIds = byRole.map((r) => r.roleId);
      const roles = await prisma.role.findMany({
        where: { id: { in: roleIds } },
        select: { id: true, name: true },
      });
      const roleNameById = new Map(roles.map((r) => [r.id, r.name]));
      const byStatus = await prisma.user.groupBy({
        by: ["status"],
        _count: true,
        where: { institutionId },
      });
      const rows = [
        ...byRole.map((r) => ({
          dimension: "Role: " + (roleNameById.get(r.roleId) ?? r.roleId),
          count: r._count,
        })),
        ...byStatus.map((s) => ({
          dimension: "Status: " + s.status,
          count: s._count,
        })),
      ];
      const data = {
        generatedAt: new Date().toISOString(),
        reportType: "users",
        summary: { byRole: Object.fromEntries(roles.map((r) => [r.name, byRole.find((b) => b.roleId === r.id)?._count ?? 0])), byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])) },
        rows,
      };
      if (format === "csv") {
        const csv = toCsv(rows as Record<string, unknown>[], ["dimension", "count"]);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="report-users-${new Date().toISOString().slice(0, 10)}.csv"`,
          },
        });
      }
      return NextResponse.json(data);
    }

    if (type === "academic") {
      const [sections, activeCounts] = await Promise.all([
        prisma.section.findMany({
          where: { branch: { institutionId } },
          select: {
            id: true,
            name: true,
            maxCapacity: true,
            gradeLevel: { select: { name: true, sequence: true } },
            branch: { select: { name: true } },
          },
          orderBy: [{ gradeLevel: { sequence: "asc" } }, { name: "asc" }],
          take: MAX_TABLE,
        }),
        prisma.enrollment.groupBy({
          by: ["sectionId"],
          _count: true,
          where: { status: "ACTIVE", section: { branch: { institutionId } } },
        }),
      ]);
      const countBySection = new Map(activeCounts.map((c) => [c.sectionId, c._count]));
      const rows = sections.map((s) => ({
        sectionId: s.id,
        sectionName: s.name,
        grade: s.gradeLevel?.name ?? "",
        branch: s.branch?.name ?? "",
        enrolled: countBySection.get(s.id) ?? 0,
        maxCapacity: s.maxCapacity,
        utilization: s.maxCapacity > 0 ? Math.round(((countBySection.get(s.id) ?? 0) / s.maxCapacity) * 100) : 0,
      }));
      const data = {
        generatedAt: new Date().toISOString(),
        reportType: "academic",
        summary: {
          totalSections: sections.length,
          totalEnrolled: rows.reduce((a, r) => a + r.enrolled, 0),
          avgUtilization: rows.length ? Math.round(rows.reduce((a, r) => a + r.utilization, 0) / rows.length) : 0,
        },
        rows,
      };
      if (format === "csv") {
        const csv = toCsv(rows as Record<string, unknown>[], ["sectionId", "sectionName", "grade", "branch", "enrolled", "maxCapacity", "utilization"]);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="report-academic-${new Date().toISOString().slice(0, 10)}.csv"`,
          },
        });
      }
      return NextResponse.json(data);
    }

    if (type === "assignments") {
      const assignments = await prisma.assignment.findMany({
        where: { schedule: { section: { branch: { institutionId } } } },
        select: {
          id: true,
          title: true,
          type: true,
          dueDate: true,
          maxPoints: true,
          schedule: {
            select: {
              section: { select: { name: true }, branch: { select: { name: true } } },
              subject: { select: { code: true } },
            },
          },
          _count: { select: { submissions: true } },
        },
        orderBy: { dueDate: "desc" },
        take: MAX_TABLE,
      });
      const submissionCounts = await prisma.submission.groupBy({
        by: ["assignmentId", "status"],
        _count: true,
        where: {
          assignmentId: { in: assignments.map((a) => a.id) },
        },
      });
      const byAssignment = new Map<string, { submitted: number; graded: number }>();
      for (const s of submissionCounts) {
        const cur = byAssignment.get(s.assignmentId) ?? { submitted: 0, graded: 0 };
        if (s.status === "SUBMITTED" || s.status === "LATE") cur.submitted += s._count;
        if (s.status === "GRADED" || s.status === "RETURNED") cur.graded += s._count;
        byAssignment.set(s.assignmentId, cur);
      }
      const rows = assignments.map((a) => {
        const sub = byAssignment.get(a.id) ?? { submitted: 0, graded: 0 };
        return {
          assignmentId: a.id,
          title: a.title,
          type: a.type,
          dueDate: a.dueDate?.toISOString() ?? "",
          subject: a.schedule?.subject?.code ?? "",
          section: a.schedule?.section?.name ?? "",
          branch: a.schedule?.section?.branch?.name ?? "",
          maxPoints: a.maxPoints,
          totalSubmissions: a._count.submissions,
          submitted: sub.submitted,
          graded: sub.graded,
        };
      });
      const data = {
        generatedAt: new Date().toISOString(),
        reportType: "assignments",
        summary: {
          totalAssignments: assignments.length,
          totalSubmissions: rows.reduce((a, r) => a + r.totalSubmissions, 0),
          totalGraded: rows.reduce((a, r) => a + r.graded, 0),
        },
        rows,
      };
      if (format === "csv") {
        const csv = toCsv(rows as Record<string, unknown>[], [
          "assignmentId", "title", "type", "dueDate", "subject", "section", "branch", "maxPoints", "totalSubmissions", "submitted", "graded",
        ]);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="report-assignments-${new Date().toISOString().slice(0, 10)}.csv"`,
          },
        });
      }
      return NextResponse.json(data);
    }

    if (type === "audit") {
      const where: { user?: { institutionId: string; id?: string }; action?: string; createdAt?: { gte?: Date; lte?: Date } } = {
        user: { institutionId },
      };
      if (from || to) {
        where.createdAt = {};
        if (from) where.createdAt.gte = new Date(from);
        if (to) where.createdAt.lte = new Date(to);
      }
      const actionParam = searchParams.get("action")?.trim();
      if (actionParam) where.action = actionParam;
      const userIdParam = searchParams.get("userId")?.trim();
      if (userIdParam) where.user = { institutionId, id: userIdParam };

      const logs = await prisma.auditLog.findMany({
        where,
        include: { user: { select: { email: true, profile: true } } },
        orderBy: { createdAt: "desc" },
        take: limit,
      });
      const rows = logs.map((l) => {
        const profile = (l.user?.profile as { firstName?: string; lastName?: string }) ?? {};
        const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || (l.user?.email ?? "");
        return {
          id: l.id,
          createdAt: l.createdAt.toISOString(),
          userEmail: l.user?.email ?? "",
          userName: name,
          action: l.action,
          resource: l.resource,
          resourceId: l.resourceId ?? "",
          details: JSON.stringify(l.details ?? {}),
        };
      });
      const data = {
        generatedAt: new Date().toISOString(),
        reportType: "audit",
        summary: { totalEntries: rows.length, from: from ?? null, to: to ?? null },
        rows,
      };
      if (format === "csv") {
        const csv = toCsv(rows as Record<string, unknown>[], ["id", "createdAt", "userEmail", "userName", "action", "resource", "resourceId", "details"]);
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="report-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
          },
        });
      }
      return NextResponse.json(data);
    }

    return NextResponse.json({ error: "Unknown type" }, { status: 400 });
  } catch (err) {
    console.error("Reports API error:", err);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
