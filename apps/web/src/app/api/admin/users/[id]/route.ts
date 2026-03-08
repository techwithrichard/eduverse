import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";
import type { Prisma } from "@eduverse/database";

/**
 * PATCH: update user (edit drawer) or deactivate (soft delete with optional reason).
 * Body: { profile?, status? } or { deactivate: true, reason? }
 */
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  const { id } = params;

  let body: { profile?: { firstName?: string; lastName?: string; phone?: string }; status?: string; deactivate?: boolean; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({ where: { id, institutionId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (body.deactivate) {
    await prisma.user.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });
    return NextResponse.json({ ok: true, message: "User deactivated." });
  }

  const ALLOWED_PROFILE_KEYS = ["firstName", "lastName", "phone", "username", "avatar", "dateOfBirth"] as const;
  const data: { profile?: object; status?: "ACTIVE" | "PENDING" | "SUSPENDED" } = {};
  if (body.profile && typeof body.profile === "object" && !Array.isArray(body.profile)) {
    const current = (user.profile as Record<string, unknown>) ?? {};
    const sanitized: Record<string, unknown> = { ...current };
    for (const key of Object.keys(body.profile)) {
      if (ALLOWED_PROFILE_KEYS.includes(key as (typeof ALLOWED_PROFILE_KEYS)[number])) {
        const v = (body.profile as Record<string, unknown>)[key];
        if (typeof v === "string" || typeof v === "undefined" || v === null) sanitized[key] = v ?? null;
      }
    }
    data.profile = sanitized;
  }
  if (body.status === "ACTIVE" || body.status === "PENDING" || body.status === "SUSPENDED") {
    data.status = body.status;
  }

  const updated = await prisma.user.update({
    where: { id },
    data: data as Prisma.UserUpdateInput,
    include: { userRoles: { include: { role: true } } },
  });
  return NextResponse.json(updated);
}
