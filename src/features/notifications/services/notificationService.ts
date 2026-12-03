import type { Notification } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

/**
 * Lists all notifications for a user, newest first.
 */
export async function listUserNotifications(
  userId: string
): Promise<Notification[]> {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Returns the count of unread notifications for a user.
 */
export async function getUnreadNotificationCount(
  userId: string
): Promise<number> {
  return prisma.notification.count({
    where: {
      userId,
      readAt: null,
    },
  });
}

/**
 * Marks a single notification owned by the user as read.
 */
export async function markNotificationRead(
  notificationId: string,
  userId: string
): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return result.count;
}

/**
 * Marks all unread notifications for the user as read.
 */
export async function markAllNotificationsRead(
  userId: string
): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  return result.count;
}
