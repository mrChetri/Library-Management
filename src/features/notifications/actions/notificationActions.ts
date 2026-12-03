"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuthError, requireUserProfile } from "@/shared/auth/guards";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";

const markNotificationReadSchema = z.object({
  notificationId: z.string().trim().min(1, "Notification ID is required."),
});

export type NotificationActionResult =
  | { success: true }
  | { success: false; error: string };

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AuthError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export async function markNotificationReadAction(
  notificationId: string
): Promise<NotificationActionResult> {
  try {
    const profile = await requireUserProfile();
    const parsed = markNotificationReadSchema.safeParse({ notificationId });
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Notification ID is required.",
      };
    }

    await markNotificationRead(parsed.data.notificationId, profile.id);
    revalidatePath("/member/notifications");
    revalidatePath("/member");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: toErrorMessage(error, "Unable to mark notification as read."),
    };
  }
}

export async function markAllNotificationsReadAction(): Promise<NotificationActionResult> {
  try {
    const profile = await requireUserProfile();
    await markAllNotificationsRead(profile.id);
    revalidatePath("/member/notifications");
    revalidatePath("/member");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: toErrorMessage(error, "Unable to mark notifications as read."),
    };
  }
}
