/**
 * GET /api/auth/api-token — returns a short-lived JWT for calling the Eduverse API (apps/api).
 * Requires an active NextAuth session. Use: Authorization: Bearer <token> when calling the API.
 */
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/server";
import { SignJWT } from "jose";

const ALG = "HS256";
const EXPIRES_IN_SECONDS = 300; // 5 minutes

export async function GET() {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + EXPIRES_IN_SECONDS;
  const jwt = await new SignJWT({
    id: session.user.id,
    email: session.user.email ?? undefined,
    institutionId: session.user.institutionId ?? undefined,
    roleNames: session.user.roleNames ?? undefined,
    iat,
    exp,
  })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(new TextEncoder().encode(secret));
  return NextResponse.json({ token: jwt, expiresIn: EXPIRES_IN_SECONDS });
}
