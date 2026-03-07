/**
 * REST auth: POST /api/v1/auth/refresh (requirements Section 4.2).
 * With JWT strategy, refresh is handled by NextAuth (session extended on activity).
 * This route returns current session if valid.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    ok: true,
    userId: session.user.id,
    institutionId: session.user.institutionId,
  });
}
