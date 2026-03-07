/**
 * PATCH /api/notifications/read-all — mark all in-app notifications as read for current user.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { prisma } from "@eduverse/database";

export async function PATCH() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.notification.updateMany({
    where: { userId: session.user.id, channel: "IN_APP", readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
