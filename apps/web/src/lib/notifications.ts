/**
 * Notification creation helper (requirements 7.2).
 * Event → channel mapping: Assignment posted, Grade published, Competition starting, Project featured, Account approval.
 * Channels: In-app (persisted), Email/SMS/Slack (stub for future).
 */
import { prisma } from "@eduverse/database";
import type { NotificationEventType, NotificationChannel } from "@eduverse/database";

export type CreateNotificationInput = {
  userId: string;
  eventType: NotificationEventType;
  channel?: NotificationChannel;
  title: string;
  body?: string | null;
  linkUrl?: string | null;
};

export async function createNotification(input: CreateNotificationInput): Promise<string> {
  const n = await prisma.notification.create({
    data: {
      userId: input.userId,
      eventType: input.eventType,
      channel: input.channel ?? "IN_APP",
      title: input.title,
      body: input.body ?? null,
      linkUrl: input.linkUrl ?? null,
    },
  });
  return n.id;
}

/** Create in-app notification for one user. */
export async function notifyUser(
  userId: string,
  eventType: NotificationEventType,
  title: string,
  opts?: { body?: string; linkUrl?: string }
): Promise<string> {
  return createNotification({
    userId,
    eventType,
    channel: "IN_APP",
    title,
    body: opts?.body ?? null,
    linkUrl: opts?.linkUrl ?? null,
  });
}

/** Notify multiple users (e.g. students in class). Runs notifications in parallel. */
export async function notifyUsers(
  userIds: string[],
  eventType: NotificationEventType,
  title: string,
  opts?: { body?: string; linkUrl?: string }
): Promise<string[]> {
  if (userIds.length === 0) return [];
  return Promise.all(userIds.map((userId) => notifyUser(userId, eventType, title, opts)));
}
