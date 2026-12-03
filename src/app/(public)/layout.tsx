import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { getCurrentUserProfile } from "@/shared/auth/guards";
import { PublicShell } from "@/shared/components/PublicShell";
import { listActiveCategories } from "@/features/catalogue/services/catalogueService";
import { getUnreadNotificationCount } from "@/features/notifications/services/notificationService";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isClerkEnabled = isClerkConfigured();
  const [profile, categories] = await Promise.all([
    isClerkEnabled ? getCurrentUserProfile() : Promise.resolve(null),
    listActiveCategories().catch(() => []),
  ]);

  const unreadNotificationsCount = profile
    ? await getUnreadNotificationCount(profile.id).catch(() => 0)
    : 0;

  return (
    <PublicShell
      isClerkEnabled={isClerkEnabled}
      isSignedIn={Boolean(profile)}
      userRole={profile?.role ?? null}
      categories={categories}
      unreadNotificationsCount={unreadNotificationsCount}
    >
      {children}
    </PublicShell>
  );
}
