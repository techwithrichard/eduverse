/**
 * PATCH /api/admin/integrations — stub: save LMS/SIS config (School Admin).
 * Body: { provider: "lms" | "sis", baseUrl?: string, apiKey?: string }
 * Phase 4: values could be stored in Institution.settings or a dedicated table.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.roleNames?.includes("School Admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const provider = body.provider === "lms" || body.provider === "sis" ? body.provider : null;
  if (!provider) {
    return NextResponse.json({ error: "provider must be lms or sis" }, { status: 400 });
  }

  // Stub: accept and return success without persisting (Phase 4 placeholder)
  return NextResponse.json({
    ok: true,
    message: "Integration config received (stub). Persist in Institution.settings when connector is implemented.",
  });
}
