/**
 * Express middleware: require valid JWT (Bearer or query.token).
 * Attaches req.user = { id, email, institutionId, roleNames }.
 */
import type { Request, Response, NextFunction } from "express";
import { verifyApiToken, extractToken } from "../auth/jwt.js";

export type AuthUser = { id: string; email?: string; institutionId?: string; roleNames?: string[] };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: "Missing or invalid Authorization. Use Bearer <token> or ?token=." });
    return;
  }
  verifyApiToken(token)
    .then((payload) => {
      req.user = {
        id: payload.id,
        email: payload.email,
        institutionId: payload.institutionId,
        roleNames: payload.roleNames,
      };
      next();
    })
    .catch(() => {
      res.status(401).json({ error: "Invalid or expired token." });
    });
}
