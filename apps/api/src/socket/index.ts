/**
 * Socket.io setup: classroom and notifications namespaces (requirements Section 5 & 7).
 */
import type { Server } from "socket.io";
import { attachClassroomNamespace } from "./classroom.js";
import { attachNotificationsNamespace } from "./notifications.js";

let notificationsNamespace: ReturnType<Server["of"]> | null = null;

export function attachSocketNamespaces(io: Server): void {
  // /classroom — connect with ?classId=xyz (requirements: WebSocket /ws/classroom/:classId)
  const classroomNs = io.of("/classroom");
  attachClassroomNamespace(classroomNs);

  // /notifications — connect with ?userId=xyz (requirements: WebSocket /ws/notifications/:userId)
  const ns = io.of("/notifications");
  notificationsNamespace = ns;
  attachNotificationsNamespace(ns);
}

export function getNotificationsNamespace(): ReturnType<Server["of"]> | null {
  return notificationsNamespace;
}

export { emitToUser } from "./notifications.js";
