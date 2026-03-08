/**
 * GET /api/admin/settings — load institution and settings (School Admin).
 * PATCH /api/admin/settings — update institution name, slug, primaryColor, settings JSON.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export type InstitutionSettings = {
  email?: {
    smtpHost?: string;
    smtpPort?: number;
    smtpUser?: string;
    smtpPassword?: string;
    smtpFromEmail?: string;
    smtpFromName?: string;
  };
  integrations?: {
    lms?: { baseUrl?: string; apiKey?: string };
    sis?: { baseUrl?: string; apiKey?: string };
    sentryDsn?: string;
    logRocketAppId?: string;
    meilisearchHost?: string;
    meilisearchApiKey?: string;
    judge0Url?: string;
    judge0ApiKey?: string;
  };
  general?: {
    timezone?: string;
    auditRetentionDays?: number;
  };
  security?: {
    sessionMaxAgeDays?: number;
  };
  features?: {
    competitionsEnabled?: boolean;
    familyPortalEnabled?: boolean;
    notificationsEmailEnabled?: boolean;
  };
};

function getSettings(institution: { settings: unknown }): InstitutionSettings {
  const s = institution.settings;
  if (s && typeof s === "object" && !Array.isArray(s)) return s as InstitutionSettings;
  return {};
}

/** Mask secret fields for GET (do not send API keys / passwords to client in full). */
function maskSecrets(settings: InstitutionSettings): InstitutionSettings {
  const out: InstitutionSettings = { ...settings };
  if (out.integrations) {
    out.integrations = { ...out.integrations };
    ["lms", "sis"].forEach((k) => {
      const v = (out.integrations as Record<string, { apiKey?: string } | undefined>)[k];
      if (v?.apiKey) (out.integrations as Record<string, { apiKey?: string }>)[k] = { ...v, apiKey: "••••••••" };
    });
    if (out.integrations.meilisearchApiKey) out.integrations.meilisearchApiKey = "••••••••";
    if (out.integrations.judge0ApiKey) out.integrations.judge0ApiKey = "••••••••";
  }
  if (out.email) {
    out.email = { ...out.email };
    if (out.email.smtpUser) out.email.smtpUser = "••••••••";
    if (out.email.smtpPassword) out.email.smtpPassword = "••••••••";
  }
  return out;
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
    select: { id: true, name: true, slug: true, primaryColor: true, tier: true, status: true, settings: true },
  });
  if (!institution) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

  const settings = getSettings(institution);
  return NextResponse.json({
    institution: {
      id: institution.id,
      name: institution.name,
      slug: institution.slug,
      primaryColor: institution.primaryColor,
      tier: institution.tier,
      status: institution.status,
    },
    settings: maskSecrets(settings),
  });
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const institutionId = session.user.institutionId as string;
  if (!institutionId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: {
    name?: string;
    slug?: string;
    primaryColor?: string;
    settings?: InstitutionSettings;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const institution = await prisma.institution.findUnique({
    where: { id: institutionId },
    select: { settings: true },
  });
  if (!institution) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

  const currentSettings = getSettings(institution);

  const data: { name?: string; slug?: string; primaryColor?: string; settings?: object } = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.slug === "string" && body.slug.trim()) {
    const slug = body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (slug) data.slug = slug;
  }
  if (typeof body.primaryColor === "string" && /^#[0-9A-Fa-f]{6}$/.test(body.primaryColor)) data.primaryColor = body.primaryColor;

  if (body.settings && typeof body.settings === "object") {
    const next = body.settings as InstitutionSettings;
    const mask = "••••••••";
    const keepIfMasked = (val: string | undefined, current: string | undefined) =>
      val && val !== mask ? val : current;
    const merged: InstitutionSettings = {
      email: {
        ...currentSettings.email,
        ...next.email,
        smtpUser: keepIfMasked(next.email?.smtpUser, currentSettings.email?.smtpUser),
        smtpPassword: keepIfMasked(next.email?.smtpPassword, currentSettings.email?.smtpPassword),
      },
      integrations: {
        ...currentSettings.integrations,
        ...next.integrations,
        lms: {
          ...currentSettings.integrations?.lms,
          ...next.integrations?.lms,
          apiKey: keepIfMasked(next.integrations?.lms?.apiKey, currentSettings.integrations?.lms?.apiKey),
        },
        sis: {
          ...currentSettings.integrations?.sis,
          ...next.integrations?.sis,
          apiKey: keepIfMasked(next.integrations?.sis?.apiKey, currentSettings.integrations?.sis?.apiKey),
        },
        meilisearchApiKey: keepIfMasked(next.integrations?.meilisearchApiKey, currentSettings.integrations?.meilisearchApiKey),
        judge0ApiKey: keepIfMasked(next.integrations?.judge0ApiKey, currentSettings.integrations?.judge0ApiKey),
      },
      general: { ...currentSettings.general, ...next.general },
      security: { ...currentSettings.security, ...next.security },
      features: { ...currentSettings.features, ...next.features },
    };
    data.settings = merged as object;
  }

  await prisma.institution.update({
    where: { id: institutionId },
    data,
  });

  return NextResponse.json({ ok: true });
}
