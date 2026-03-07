/**
 * GET /api/me — current user profile (for settings).
 * PATCH /api/me — update profile (firstName, lastName, etc.).
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, profile: true, status: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const profile = (user.profile as Record<string, unknown>) ?? {};
  return NextResponse.json({
    id: user.id,
    email: user.email,
    profile: {
      firstName: profile.firstName ?? "",
      lastName: profile.lastName ?? "",
      username: profile.username ?? "",
      phone: profile.phone ?? "",
    },
    status: user.status,
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const profile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { profile: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const current = (profile.profile as Record<string, unknown>) ?? {};
  const updates: Record<string, unknown> = {};
  if (typeof body.firstName === "string") updates.firstName = body.firstName;
  if (typeof body.lastName === "string") updates.lastName = body.lastName;
  if (typeof body.username === "string") updates.username = body.username;
  if (typeof body.phone === "string") updates.phone = body.phone;

  const newProfile = { ...current, ...updates };
  await prisma.user.update({
    where: { id: session.user.id },
    data: { profile: newProfile },
  });

  return NextResponse.json({ ok: true });
}
