/**
 * GET /api/search?q=...&type=users|projects|assignments
 * Mock search (DB-backed): indexes users, projects, assignments by institution.
 * Optional: integrate Meilisearch when MEILISEARCH_HOST is set.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

const MAX_RESULTS = 10;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const institutionId = session.user.institutionId as string | undefined;
  if (!institutionId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const typeParam = searchParams.get("type") ?? "all"; // all | users | projects | assignments

  if (!q) {
    return NextResponse.json({ users: [], projects: [], assignments: [] });
  }

  const isAdmin = session.user.roleNames?.includes("School Admin");

  const [users, projects, assignments] = await Promise.all([
    typeParam === "assignments" || typeParam === "projects"
      ? Promise.resolve([] as Awaited<ReturnType<typeof prisma.user.findMany>>)
      : prisma.user.findMany({
          where: {
            institutionId,
            status: { not: "ARCHIVED" },
            OR: [{ email: { contains: q, mode: "insensitive" } }],
          },
          select: {
            id: true,
            email: true,
            profile: true,
          },
          take: MAX_RESULTS,
        }),
    typeParam === "users" || typeParam === "assignments"
      ? Promise.resolve([] as Awaited<ReturnType<typeof prisma.project.findMany>>)
      : prisma.project.findMany({
          where: {
            student: { institutionId },
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            visibility: true,
            studentId: true,
          },
          take: MAX_RESULTS,
        }),
    typeParam === "users" || typeParam === "projects"
      ? Promise.resolve([] as Awaited<ReturnType<typeof prisma.assignment.findMany>>)
      : prisma.assignment.findMany({
          where: {
            schedule: { section: { branch: { institutionId } } },
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            scheduleId: true,
            schedule: { select: { section: { select: { name: true } }, subject: { select: { code: true } } } },
          },
          take: MAX_RESULTS,
        }),
  ]);

  const userList = users.map((u) => {
    const profile = (u.profile as { firstName?: string; lastName?: string; username?: string }) ?? {};
    const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || profile.username || u.email;
    return {
      id: u.id,
      title: name,
      subtitle: u.email,
      type: "user" as const,
      url: isAdmin ? `/admin/users?search=${encodeURIComponent(u.email)}` : undefined,
    };
  });

  const projectList = projects.map((p) => ({
    id: p.id,
    title: p.title,
    subtitle: p.description ?? undefined,
    type: "project" as const,
    url: `/learn/projects/${p.id}`,
  }));

  const assignmentList = assignments.map((a) => ({
    id: a.id,
    title: a.title,
    subtitle: [a.schedule?.subject?.code, a.schedule?.section?.name].filter(Boolean).join(" · ") ?? undefined,
    type: "assignment" as const,
    url: `/learn/assignments/${a.id}`,
  }));

  return NextResponse.json({
    users: userList,
    projects: projectList,
    assignments: assignmentList,
  });
}
