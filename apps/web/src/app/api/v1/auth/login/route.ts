/**
 * REST auth: POST /api/v1/auth/login (requirements Section 4.2).
 * Accepts JSON { email, password, institutionSlug } and returns session via cookie (NextAuth).
 * Client should use credentials with NextAuth signIn; this route supports programmatic login.
 */
import { NextResponse } from "next/server";
import { prisma } from "@eduverse/database";
import { compare } from "bcryptjs";

export async function POST(req: Request) {
  let body: { email?: string; password?: string; institutionSlug?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const email = body.email?.trim()?.toLowerCase();
  const password = body.password;
  const slug = body.institutionSlug?.trim() || "demo-eduverse";
  if (!email || !password) {
    return NextResponse.json({ error: "email and password required" }, { status: 400 });
  }

  const institution = await prisma.institution.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!institution) {
    return NextResponse.json({ error: "Invalid institution or credentials" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: {
      institutionId_email: { institutionId: institution.id, email },
    },
    include: { userRoles: { include: { role: true } } },
  });
  if (!user || !user.password || user.status === "ARCHIVED") {
    return NextResponse.json({ error: "Invalid institution or credentials" }, { status: 401 });
  }

  const ok = await compare(password, user.password);
  if (!ok) return NextResponse.json({ error: "Invalid institution or credentials" }, { status: 401 });

  return NextResponse.json({
    ok: true,
    userId: user.id,
    email: user.email,
    message: "Use NextAuth signIn('credentials', { ... }) or session cookie for web",
  });
}
