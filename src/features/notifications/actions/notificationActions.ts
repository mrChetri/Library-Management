"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireUserProfile } from "@/shared/auth/guards";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";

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
    const trimmedId = notificationId.trim();
    if (!trimmedId) {
      return { success: false, error: "Notification ID is required." };
    }

    await markNotificationRead(trimmedId, profile.id);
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
