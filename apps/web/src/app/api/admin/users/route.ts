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

/** Simple email format check */
function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
}

/** Guardian payload when creating a student */
type GuardianInput = {
  type: "father" | "mother";
  fullName: string;
  email: string;
  phone?: string;
};

/**
 * POST: create user (Add User stepper).
 * Body: { email, profile: { firstName, lastName, phone?, dateOfBirth? }, roleIds, sendWelcomeEmail?, sectionIds?, guardians?, notificationRecipient? }
 * When roleIds includes Student: guardians (at least one with valid email) and notificationRecipient are required.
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
    profile: { firstName: string; lastName: string; phone?: string; dateOfBirth?: string };
    roleIds: string[];
    sendWelcomeEmail?: boolean;
    sectionIds?: string[];
    guardians?: GuardianInput[];
    notificationRecipient?: "father" | "mother" | "both";
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!body.email || !body.profile?.firstName || !body.profile?.lastName || !Array.isArray(body.roleIds) || body.roleIds.length === 0) {
    return NextResponse.json({ error: "email, profile.firstName, profile.lastName, roleIds required" }, { status: 400 });
  }

  const roleNames = await prisma.role.findMany({ where: { id: { in: body.roleIds } }, select: { name: true } }).then((r) => r.map((x) => x.name));
  const creatingStudent = roleNames.includes("Student");

  // When creating a student with guardians payload, validate at least one guardian with valid email (new registration flow).
  // When guardians is omitted, allow creation without parents for backwards compatibility (existing flows / existing students).
  if (creatingStudent && Array.isArray(body.guardians) && body.guardians.length > 0) {
    const withEmail = body.guardians.filter((g) => g?.email?.trim());
    if (withEmail.length === 0) {
      return NextResponse.json(
        { error: "At least one parent/guardian with a valid email is required when creating a student." },
        { status: 400 }
      );
    }
    const emails = withEmail.map((g) => g.email.trim().toLowerCase());
    if (new Set(emails).size !== emails.length) {
      return NextResponse.json({ error: "Parent/guardian emails must be unique." }, { status: 400 });
    }
    for (const g of withEmail) {
      if (!isValidEmail(g.email)) {
        return NextResponse.json({ error: `Invalid email for ${g.type}: ${g.email}` }, { status: 400 });
      }
      if (!g.fullName?.trim()) {
        return NextResponse.json({ error: `Full name required for ${g.type}.` }, { status: 400 });
      }
    }
    if (!body.notificationRecipient || !["father", "mother", "both"].includes(body.notificationRecipient)) {
      return NextResponse.json({ error: "notificationRecipient must be father, mother, or both." }, { status: 400 });
    }
  }

  const existing = await prisma.user.findUnique({
    where: { institutionId_email: { institutionId, email: body.email.trim().toLowerCase() } },
  });
  if (existing) return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });

  const bcrypt = await import("bcryptjs");
  const { randomBytes } = await import("crypto");
  const tempPassword = randomBytes(16).toString("base64url").slice(0, 16) + "Aa1!";
  const hashedPassword = await bcrypt.hash(tempPassword, 10);
  const profile: Record<string, unknown> = {
    firstName: body.profile.firstName,
    lastName: body.profile.lastName,
    username: body.email.split("@")[0],
    phone: body.profile.phone,
  };
  if (body.profile.dateOfBirth) profile.dateOfBirth = body.profile.dateOfBirth;

  const guardians: GuardianInput[] = (creatingStudent && Array.isArray(body.guardians) ? body.guardians : []).filter(
    (g): g is GuardianInput => g != null && (g as GuardianInput).type != null && (g as GuardianInput).email != null
  );
  const notificationRecipient = creatingStudent ? (body.notificationRecipient ?? "both") : undefined;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        institutionId,
        email: body.email.trim().toLowerCase(),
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
      const toEnroll: { studentId: string; sectionId: string }[] = [];
      for (const sectionId of body.sectionIds) {
        const can = batchResults.get(sectionId);
        if (can?.allowed) toEnroll.push({ studentId: user.id, sectionId });
        else if (can && !can.allowed && "error" in can) {
          enrollmentSkipped.push({ sectionId, reason: can.error, code: can.code });
        }
      }
      if (toEnroll.length > 0) {
        await tx.enrollment.createMany({
          data: toEnroll,
          skipDuplicates: true,
        });
      }
    }

    const guardianEmails = guardians
      .filter((g) => g.email?.trim() && isValidEmail(g.email))
      .map((g) => g.email!.trim().toLowerCase());
    const existingGuardians =
      guardianEmails.length > 0
        ? await tx.user.findMany({
            where: { institutionId, email: { in: guardianEmails } },
            select: { id: true, email: true },
          })
        : [];
    const guardianByEmail = new Map(existingGuardians.map((u) => [u.email, u]));

    const guardianStudentData: {
      guardianId: string;
      studentId: string;
      relationship: string;
      isPrimary: boolean;
      canViewGrades: boolean;
      canViewPortfolio: boolean;
      canCommunicate: boolean;
      receivesNotifications: boolean;
    }[] = [];
    let isFirstGuardian = true;
    for (const g of guardians) {
      if (!g.email?.trim() || !isValidEmail(g.email)) continue;
      const email = g.email.trim().toLowerCase();
      const parts = (g.fullName?.trim() || "Guardian").split(/\s+/);
      const firstName = parts[0] ?? "Guardian";
      const lastName = parts.slice(1).join(" ") || firstName;
      let guardianUser = guardianByEmail.get(email);
      if (!guardianUser) {
        const guardPassword = randomBytes(16).toString("base64url").slice(0, 16) + "Aa1!";
        guardianUser = await tx.user.create({
          data: {
            institutionId,
            email,
            profile: { firstName, lastName, username: email.split("@")[0], phone: g.phone?.trim() || undefined },
            password: await bcrypt.hash(guardPassword, 10),
            status: "PENDING",
          },
          select: { id: true, email: true },
        });
        guardianByEmail.set(email, guardianUser);
      }
      const receivesNotifications =
        notificationRecipient === "both" ||
        (notificationRecipient === "father" && g.type === "father") ||
        (notificationRecipient === "mother" && g.type === "mother");
      guardianStudentData.push({
        guardianId: guardianUser.id,
        studentId: user.id,
        relationship: g.type === "father" ? "father" : g.type === "mother" ? "mother" : "Guardian",
        isPrimary: isFirstGuardian,
        canViewGrades: true,
        canViewPortfolio: true,
        canCommunicate: true,
        receivesNotifications,
      });
      isFirstGuardian = false;
    }
    if (guardianStudentData.length > 0) {
      await tx.guardianStudent.createMany({ data: guardianStudentData });
    }

    return { user, enrollmentSkipped };
  });

  return NextResponse.json({
    id: result.user.id,
    email: result.user.email,
    profile: result.user.profile,
    status: result.user.status,
    userRoles: result.user.userRoles,
    tempPassword,
    message: body.sendWelcomeEmail !== false ? "User created. Send welcome email via your provider." : "User created.",
    ...(result.enrollmentSkipped.length > 0 && { enrollmentSkipped: result.enrollmentSkipped }),
  });
}
