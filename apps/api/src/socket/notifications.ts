/**
 * Socket.io notifications namespace: /ws/notifications (requirements 4.2, 7.2).
 * Connect with ?userId=xyz. Server can emit to room(userId) for push notifications.
 */
import type { Namespace } from "socket.io";

export function attachNotificationsNamespace(ns: Namespace): void {
  ns.on("connection", (socket) => {
    const userId = (socket.handshake.query?.userId as string) || (socket.handshake.auth?.userId as string);
    if (!userId) {
      socket.emit("error", { message: "userId required in query or auth" });
      socket.disconnect(true);
      return;
    }

    const roomId = `user:${userId}`;
    socket.join(roomId);
    socket.emit("notifications:ready", { userId });

    socket.on("disconnect", () => {
      // room leave is automatic
    });
  });
}

/**
 * Emit a notification to a user (call from API routes or services).
 */
export function emitToUser(ns: Namespace, userId: string, event: string, payload: unknown): void {
  ns.to(`user:${userId}`).emit(event, payload);
}
