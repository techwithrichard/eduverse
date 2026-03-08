/**
 * Socket.io auth: verify JWT from handshake and attach userId to socket.data.
 * Client must send token in handshake: auth: { token: "<jwt>" } or query: { token: "<jwt>" }.
 * JWT is obtained from Next.js GET /api/auth/api-token (with cookies).
 */
import { verifyApiToken, extractTokenFromHandshake, type JWTPayload } from "../auth/jwt.js";

export type SocketAuthPayload = JWTPayload;

export type HandshakeLike = { auth?: { token?: string }; query?: Record<string, string | string[]> };

/** Verify handshake token and return payload. Throws if invalid. */
export async function verifySocketAuth(handshake: HandshakeLike): Promise<SocketAuthPayload> {
  const token = extractTokenFromHandshake(handshake);
  if (!token) throw new Error("Missing token in handshake.auth.token or handshake.query.token");
  return verifyApiToken(token);
}
