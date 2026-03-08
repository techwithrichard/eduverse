/**
 * JWT verification for API and Socket.io.
 * Tokens are issued by the Next.js app (GET /api/auth/api-token) and signed with NEXTAUTH_SECRET.
 * Algorithm: HS256. Payload: { id, email, institutionId, roleNames?, iat, exp }.
 */
import { SignJWT, jwtVerify } from "jose";

const SECRET = process.env.NEXTAUTH_SECRET;
const ALG = "HS256";

export type JWTPayload = {
  id: string;
  email?: string;
  institutionId?: string;
  roleNames?: string[];
  iat?: number;
  exp?: number;
};

function getSecret(): Uint8Array {
  if (!SECRET || SECRET.length < 16) {
    throw new Error("NEXTAUTH_SECRET is required for API auth (min 16 chars)");
  }
  return new TextEncoder().encode(SECRET);
}

/** Sign a JWT for the given payload (used by Next.js api-token route). */
export async function signApiToken(payload: Omit<JWTPayload, "iat" | "exp">, expiresInSeconds = 300): Promise<string> {
  const secret = getSecret();
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInSeconds;
  return new SignJWT({ ...payload, iat, exp } as Record<string, unknown>)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(secret);
}

/** Verify Bearer token and return payload. Throws if invalid. */
export async function verifyApiToken(token: string): Promise<JWTPayload> {
  const secret = getSecret();
  const { payload } = await jwtVerify(token, secret, { algorithms: [ALG] });
  const id = payload.id as string;
  if (!id) throw new Error("Invalid token: missing id");
  return {
    id,
    email: payload.email as string | undefined,
    institutionId: payload.institutionId as string | undefined,
    roleNames: payload.roleNames as string[] | undefined,
    iat: payload.iat as number | undefined,
    exp: payload.exp as number | undefined,
  };
}

/** Extract Bearer token from Authorization header or query.token */
export function extractToken(req: {
  headers?: { authorization?: string };
  query?: Record<string, string | string[] | undefined>;
}): string | null {
  const auth = req.headers?.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  const q = req.query?.token;
  if (typeof q === "string") return q.trim();
  if (Array.isArray(q) && q[0]) return String(q[0]).trim();
  return null;
}

/** Extract token from Socket.io handshake (auth.token or query.token). */
export function extractTokenFromHandshake(handshake: { auth?: { token?: string }; query?: Record<string, string | string[]> }): string | null {
  const fromAuth = handshake.auth?.token;
  if (typeof fromAuth === "string") return fromAuth.trim();
  const q = handshake.query?.token;
  if (typeof q === "string") return q.trim();
  if (Array.isArray(q) && q[0]) return String(q[0]).trim();
  return null;
}
