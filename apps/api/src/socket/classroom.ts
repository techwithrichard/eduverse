/**
 * Socket.io classroom namespace: /ws/classroom (requirements 7.1).
 * Auth: send JWT in handshake.auth.token or query.token. Pass classId (sectionId) in query or auth.
 * Server verifies JWT and validates that the user is teacher or enrolled in the section.
 */
import type { Namespace } from "socket.io";
import { prisma } from "@eduverse/database";
import { verifySocketAuth } from "./auth.js";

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

/** Check if user can join section (classId): teacher of section or enrolled student. */
async function canJoinSection(userId: string, sectionId: string): Promise<boolean> {
  const [teacherOf, enrolled] = await Promise.all([
    prisma.classSchedule.findFirst({ where: { sectionId, teacherId: userId }, select: { id: true } }),
    prisma.enrollment.findFirst({ where: { sectionId, studentId: userId, status: "ACTIVE" }, select: { id: true } }),
  ]);
  return !!teacherOf || !!enrolled;
}

/** Check if user is a teacher of this section (allowed to emit teacher:* events). */
async function isTeacherOfSection(userId: string, sectionId: string): Promise<boolean> {
  const schedule = await prisma.classSchedule.findFirst({
    where: { sectionId, teacherId: userId },
    select: { id: true },
  });
  return !!schedule;
}

export function attachClassroomNamespace(ns: Namespace): void {
  ns.on("connection", async (socket) => {
    let userId: string;
    try {
      const payload = await verifySocketAuth(socket.handshake);
      userId = payload.id;
      socket.data.userId = userId;
    } catch (err) {
      socket.emit("error", { message: err instanceof Error ? err.message : "Authentication failed" });
      socket.disconnect(true);
      return;
    }

    const classId = (socket.handshake.query?.classId as string) || (socket.handshake.auth?.classId as string);
    if (!classId) {
      socket.emit("error", { message: "classId required in query or auth" });
      socket.disconnect(true);
      return;
    }

    try {
      const allowed = await canJoinSection(userId, classId);
      if (!allowed) {
        socket.emit("error", { message: "Not authorized to join this class" });
        socket.disconnect(true);
        return;
      }
    } catch {
      socket.emit("error", { message: "Failed to verify class access" });
      socket.disconnect(true);
      return;
    }

    const roomId = `class:${classId}`;
    socket.join(roomId);

    let teacherOfSection: boolean | null = null;
    const ensureTeacher = async (): Promise<boolean> => {
      if (teacherOfSection === null) teacherOfSection = await isTeacherOfSection(userId, classId);
      return teacherOfSection;
    };

    const roomPresence = getPresence(roomId);
    roomPresence.set(socket.id, { userId, cursor: undefined });
    ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, p]) => ({ socketId: sid, ...p })));

    // Teacher starts session (broadcast to room) — only section teacher
    socket.on("classroom:start", async (payload: { classScheduleId?: string }) => {
      if (!(await ensureTeacher())) return;
      ns.to(roomId).emit("classroom:started", { classScheduleId: payload?.classScheduleId ?? classId, startedBy: userId });
    });

    // Student joins with code (validate stub; broadcast join to room)
    socket.on("classroom:join", (payload: ClassroomJoinPayload) => {
      const code = typeof payload?.code === "string" ? payload.code.slice(0, 64) : "";
      socket.emit("classroom:joined", { code, classId });
      ns.to(roomId).emit("classroom:member_joined", { userId, code });
    });

    // Real-time code sync: use only server-derived userId (never trust payload.userId)
    socket.on("code:update", (payload: CodeUpdatePayload) => {
      const cursor = payload?.cursorPosition && typeof payload.cursorPosition === "object"
        ? { line: Number(payload.cursorPosition.line) || 0, column: Number(payload.cursorPosition.column) || 0 }
        : undefined;
      const fileId = typeof payload?.fileId === "string" ? payload.fileId.slice(0, 256) : "";
      const changes = payload?.changes;
      roomPresence.set(socket.id, { userId, cursor });
      socket.to(roomId).emit("code:update", { userId, fileId, changes, cursorPosition: cursor });
      ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, x]) => ({ socketId: sid, ...x })));
    });

    // Teacher controls — only section teacher may emit
    socket.on("teacher:spotlight", async (payload: TeacherSpotlightPayload) => {
      if (!(await ensureTeacher())) return;
      const studentId = typeof payload?.studentId === "string" ? payload.studentId : "";
      ns.to(roomId).emit("teacher:spotlight", { studentId });
    });
    socket.on("teacher:freeze", async (payload: TeacherFreezePayload) => {
      if (!(await ensureTeacher())) return;
      const duration = typeof payload?.duration === "number" && payload.duration >= 0 ? Math.min(payload.duration, 300) : 0;
      ns.to(roomId).emit("teacher:freeze", { duration });
    });
    socket.on("teacher:push-code", async (payload: TeacherPushCodePayload) => {
      if (!(await ensureTeacher())) return;
      const fileId = typeof payload?.fileId === "string" ? payload.fileId.slice(0, 256) : "";
      ns.to(roomId).emit("teacher:push-code", { fileId, content: payload?.content });
    });

    socket.on("disconnect", () => {
      roomPresence.delete(socket.id);
      ns.to(roomId).emit("presence:update", Array.from(roomPresence.entries()).map(([sid, x]) => ({ socketId: sid, ...x })));
    });
  });
}
