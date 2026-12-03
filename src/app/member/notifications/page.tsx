import { requireUserProfile } from "@/shared/auth/guards";
import { NotificationsFeed } from "@/features/notifications/components/NotificationsFeed";
import { listUserNotifications } from "@/features/notifications/services/notificationService";

export const dynamic = "force-dynamic";

export default async function MemberNotificationsPage() {
  const profile = await requireUserProfile();
  const notifications = await listUserNotifications(profile.id);

  return (
    <NotificationsFeed
      notifications={notifications.map((notification) => ({
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        readAt: notification.readAt ? notification.readAt.toISOString() : null,
        emailSentAt: notification.emailSentAt
          ? notification.emailSentAt.toISOString()
          : null,
        createdAt: notification.createdAt.toISOString(),
      }))}
    />
  );
}
