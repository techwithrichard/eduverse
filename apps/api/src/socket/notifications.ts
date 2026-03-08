/**
 * Socket.io notifications namespace: /ws/notifications (requirements 4.2, 7.2).
 * Auth: send JWT in handshake.auth.token or query.token (from GET /api/auth/api-token).
 * Server derives userId from the token and joins room(userId).
 */
import type { Namespace } from "socket.io";
import { verifySocketAuth } from "./auth.js";

export function attachNotificationsNamespace(ns: Namespace): void {
  ns.on("connection", async (socket) => {
    try {
      const payload = await verifySocketAuth(socket.handshake);
      const userId = payload.id;
      socket.data.userId = userId;

      const roomId = `user:${userId}`;
      socket.join(roomId);
      socket.emit("notifications:ready", { userId });

      socket.on("disconnect", () => {
        // room leave is automatic
      });
    } catch (err) {
      socket.emit("error", { message: err instanceof Error ? err.message : "Authentication failed" });
      socket.disconnect(true);
    }
  });
}

/**
 * Emit a notification to a user (call from API routes or services).
 */
export function emitToUser(ns: Namespace, userId: string, event: string, payload: unknown): void {
  ns.to(`user:${userId}`).emit(event, payload);
}
