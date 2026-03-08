import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { Prisma } from "@eduverse/database";
import { batchCheckCanEnroll } from "@/lib/enrollment-rules";

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;

/**
 * GET: list users with cursor pagination, filters (role, status, search), sort.
 * Query: cursor?, limit?, sortBy=email|name|status|lastLoginAt, sortOrder=asc|desc, role?, status?, search?
 */
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const institutionId = session.user.institutionId as string | undefined;
  if (!institutionId || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(Number(searchParams.get("limit")) || DEFAULT_LIMIT, MAX_LIMIT);
  const sortByParam = searchParams.get("sortBy") || "email";
  const sortBy = sortByParam === "name" ? "email" : sortByParam;
  const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
  const role = searchParams.get("role") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search")?.trim() || undefined;
  const branchId = searchParams.get("branchId") ?? undefined;

  const where: Prisma.UserWhereInput = { institutionId, status: { not: "ARCHIVED" } };
  if (status) where.status = status as "ACTIVE" | "PENDING" | "SUSPENDED";
  if (role) where.userRoles = { some: { role: { name: role } } };
  if (search) where.email = { contains: search, mode: "insensitive" };
  if (branchId) {
    where.enrollments = {
      some: { status: "ACTIVE", section: { branchId } },
    };
  }

  const orderBy: Prisma.UserOrderByWithRelationInput =
    sortBy === "lastLoginAt"
      ? { lastLoginAt: sortOrder }
      : sortBy === "status"
        ? { status: sortOrder }
        : { email: sortOrder };

  const [nodes, totalCount] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        profile: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: { include: { role: true } },
        _count: { select: { enrollments: true } },
      },
      orderBy,
      take: limit + 1,
      cursor: cursor ? { id: cursor } : undefined,
      skip: cursor ? 1 : 0,
    }),
    prisma.user.count({ where }),
  ]);

  const hasMore = nodes.length > limit;
  const list = hasMore ? nodes.slice(0, limit) : nodes;
  const nextCursor = hasMore ? list[list.length - 1]?.id : null;

  const users = list.map((u) => ({
    id: u.id,
    email: u.email,
    profile: u.profile,
    status: u.status,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
    userRoles: u.userRoles,
    classesCount: u._count.enrollments,
  }));

  return NextResponse.json({ nodes: users, nextCursor, totalCount });
}

/**
 * POST: create user (Add User stepper).
 * Body: { email, profile: { firstName, lastName, phone? }, roleIds, sendWelcomeEmail?, sectionIds? }
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: {
    email: string;
    profile: { firstName: string; lastName: string; phone?: string };
    roleIds: string[];
    sendWelcomeEmail?: boolean;
    sectionIds?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.email || !body.profile?.firstName || !body.profile?.lastName || !Array.isArray(body.roleIds) || body.roleIds.length === 0) {
    return NextResponse.json({ error: "email, profile.firstName, profile.lastName, roleIds required" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({
    where: { institutionId_email: { institutionId, email: body.email } },
  });
  if (existing) return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });

  const bcrypt = await import("bcryptjs");
  const { randomBytes } = await import("crypto");
  const tempPassword = randomBytes(16).toString("base64url").slice(0, 16) + "Aa1!";
  const hashedPassword = await bcrypt.hash(tempPassword, 10);
  const profile = {
    firstName: body.profile.firstName,
    lastName: body.profile.lastName,
    username: body.email.split("@")[0],
    phone: body.profile.phone,
  };

  const user = await prisma.user.create({
    data: {
      institutionId,
      email: body.email,
      profile,
      password: hashedPassword,
      status: "PENDING",
      userRoles: { create: body.roleIds.map((roleId) => ({ roleId })) },
    },
    include: { userRoles: { include: { role: true } } },
  });

  const enrollmentSkipped: { sectionId: string; reason: string; code: string }[] = [];
  if (body.sectionIds?.length && user.userRoles.some((ur) => ur.role.name === "Student")) {
    const batchResults = await batchCheckCanEnroll(user.id, body.sectionIds);
    const toEnroll: string[] = [];
    for (const sectionId of body.sectionIds) {
      const can = batchResults.get(sectionId);
      if (can?.allowed) {
        toEnroll.push(sectionId);
      } else if (can && !can.allowed && "error" in can) {
        enrollmentSkipped.push({ sectionId, reason: can.error, code: can.code });
      }
    }
    await Promise.all(
      toEnroll.map((sectionId) =>
        prisma.enrollment.create({ data: { studentId: user.id, sectionId } }).catch(() => {})
      )
    );
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    profile: user.profile,
    status: user.status,
    userRoles: user.userRoles,
    tempPassword,
    message: body.sendWelcomeEmail !== false ? "User created. Send welcome email via your provider." : "User created.",
    ...(enrollmentSkipped.length > 0 && { enrollmentSkipped }),
  });
}
