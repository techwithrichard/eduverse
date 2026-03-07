/**
 * Socket.io classroom namespace: /ws/classroom (requirements 7.1).
 * Connect with ?classId=xyz. Events: classroom:start, classroom:join,
 * code:update, teacher:spotlight, teacher:freeze, teacher:push-code.
 */
import type { Namespace } from "socket.io";

export interface ClassroomHandshake {
  classId?: string;
}

export interface CodeUpdatePayload {
  userId: string;
  fileId: string;
  changes: unknown;
  cursorPosition?: { line: number; column: number };
}

export interface TeacherSpotlightPayload {
  studentId: string;
}

export interface TeacherFreezePayload {
  duration: number;
}

export interface TeacherPushCodePayload {
  fileId: string;
  content: string | unknown;
}

export interface ClassroomJoinPayload {
  code: string;
}

// In-memory presence: roomId -> socketId -> { userId, cursor? }
const presence = new Map<string, Map<string, { userId: string; cursor?: { line: number; column: number } }>>();

function getPresence(roomId: string): Map<string, { userId: string; cursor?: { line: number; column: number } }> {
  let m = presence.get(roomId);
  if (!m) {
    m = new Map();
    presence.set(roomId, m);
  }
  return m;
}

export function attachClassroomNamespace(ns: Namespace): void {
  ns.on("connection", (socket) => {
    const classId = (socket.handshake.query?.classId as string) || (socket.handshake.auth?.classId as string);
    if (!classId) {
      socket.emit("error", { message: "classId required in query or auth" });
      socket.disconnect(true);
      return;
    }

    const roomId = `class:${classId}`;
    socket.join(roomId);

    const userId = (socket.handshake.query?.userId as string) || (socket.handshake.auth?.userId as string) || socket.id;

    const roomPresence = getPresence(roomId);
    roomPresence.set(socket.id, { userId });
    ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, p]) => ({ socketId: sid, ...p })));

    // Teacher starts session (broadcast to room)
    socket.on("classroom:start", (payload: { classScheduleId?: string }) => {
      ns.to(roomId).emit("classroom:started", { classScheduleId: payload?.classScheduleId ?? classId, startedBy: userId });
    });

    // Student joins with code (validate stub; broadcast join to room)
    socket.on("classroom:join", (payload: ClassroomJoinPayload) => {
      socket.emit("classroom:joined", { code: payload?.code, classId });
      ns.to(roomId).emit("classroom:member_joined", { userId, code: payload?.code });
    });

    // Real-time code sync (broadcast to others in room; OT can be applied later)
    socket.on("code:update", (payload: CodeUpdatePayload) => {
      const p = roomPresence.get(socket.id);
      if (p) p.cursor = payload.cursorPosition;
      roomPresence.set(socket.id, { ...p!, userId: payload.userId, cursor: payload.cursorPosition });
      socket.to(roomId).emit("code:update", { ...payload, userId: payload.userId || userId });
      ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, x]) => ({ socketId: sid, ...x })));
    });

    // Teacher controls (broadcast to room)
    socket.on("teacher:spotlight", (payload: TeacherSpotlightPayload) => {
      ns.to(roomId).emit("teacher:spotlight", payload);
    });
    socket.on("teacher:freeze", (payload: TeacherFreezePayload) => {
      ns.to(roomId).emit("teacher:freeze", payload);
    });
    socket.on("teacher:push-code", (payload: TeacherPushCodePayload) => {
      ns.to(roomId).emit("teacher:push-code", payload);
    });

    socket.on("disconnect", () => {
      roomPresence.delete(socket.id);
      ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, x]) => ({ socketId: sid, ...x })));
    });
  });
}
