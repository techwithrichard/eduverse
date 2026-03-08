/**
 * GET /api/admin/integrations — load LMS/SIS config from institution settings.
 * PATCH /api/admin/integrations — save LMS/SIS config to Institution.settings.integrations.
 * Body: { provider: "lms" | "sis", baseUrl?: string, apiKey?: string }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

function getSettings(settings: unknown): { lms?: { baseUrl?: string; apiKey?: string }; sis?: { baseUrl?: string; apiKey?: string } } {
  if (settings && typeof settings === "object" && !Array.isArray(settings)) {
    const o = settings as Record<string, unknown>;
    const integrations = o.integrations;
    if (integrations && typeof integrations === "object" && !Array.isArray(integrations)) return integrations as { lms?: { baseUrl?: string; apiKey?: string }; sis?: { baseUrl?: string; apiKey?: string } };
  }
  return {};
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const institution = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { settings: true },
  });
  const settings = getSettings(institution?.settings ?? {});
  const mask = "••••••••";
  return NextResponse.json({
    lms: {
      baseUrl: settings.lms?.baseUrl ?? "",
      apiKey: settings.lms?.apiKey ? mask : "",
    },
    sis: {
      baseUrl: settings.sis?.baseUrl ?? "",
      apiKey: settings.sis?.apiKey ? mask : "",
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const provider = body.provider === "lms" || body.provider === "sis" ? body.provider : null;
  if (!provider) {
    return NextResponse.json({ error: "provider must be lms or sis" }, { status: 400 });
  }

  const institution = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { settings: true },
  });
  const current = (institution?.settings && typeof institution.settings === "object" && !Array.isArray(institution.settings))
    ? (institution.settings as Record<string, unknown>)
    : {};
  const integrations = (current.integrations && typeof current.integrations === "object") ? { ...(current.integrations as object) } : {};
  const mask = "••••••••";
  const existingKey = (integrations as Record<string, { apiKey?: string }>)[provider]?.apiKey;
  const newKey = typeof body.apiKey === "string" ? body.apiKey : undefined;
  (integrations as Record<string, { baseUrl?: string; apiKey?: string }>)[provider] = {
    baseUrl: typeof body.baseUrl === "string" ? body.baseUrl : (integrations as Record<string, { baseUrl?: string }>)[provider]?.baseUrl,
    apiKey: newKey && newKey !== mask ? newKey : existingKey,
  };

  await prisma.institution.update({
    where: { id: institutionId },
    data: { settings: { ...current, integrations } as object },
  });

  return NextResponse.json({ ok: true });
}
