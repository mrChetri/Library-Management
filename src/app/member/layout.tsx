import { redirect } from "next/navigation";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { AuthError, requireUserProfile } from "@/shared/auth/guards";
import { getUnreadNotificationCount } from "@/features/notifications/services/notificationService";
import {
  WorkspaceShell,
  type WorkspaceNavItem,
} from "@/shared/components/WorkspaceShell";

const MEMBER_NAV_ITEMS: WorkspaceNavItem[] = [
  { label: "Overview", href: "/member", icon: "dashboard" },
  { label: "My Loans", href: "/member/loans", icon: "loans" },
  { label: "Borrow Requests", href: "/member/requests", icon: "requests" },
  { label: "Fines & Payments", href: "/member/fines", icon: "fines" },
  { label: "Notifications", href: "/member/notifications", icon: "notifications" },
  { label: "Digital Member Card", href: "/member/profile", icon: "card" },
];

export default async function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isClerkEnabled = isClerkConfigured();
  if (!isClerkEnabled) {
    redirect("/sign-in");
  }

  let profile;
  try {
    profile = await requireUserProfile();
  } catch (error) {
    if (error instanceof AuthError && error.code === "UNAUTHENTICATED") {
      redirect("/sign-in");
    }
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-blush)] p-6">
        <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-white p-8 text-center">
          <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
            Account Unavailable
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This library profile has been archived and can no longer access the
            member portal.
          </p>
        </div>
      </main>
    );
  }

  const unreadNotificationsCount = await getUnreadNotificationCount(
    profile.id
  ).catch(() => 0);

  return (
    <WorkspaceShell
      workspaceTitle="Member Portal"
      workspaceSubtitle="Civic Reading Room"
      pageTitle="Member Workspace"
      navItems={MEMBER_NAV_ITEMS}
      isClerkEnabled={isClerkEnabled}
      isSignedIn={true}
      notificationsHref="/member/notifications"
      unreadNotificationsCount={unreadNotificationsCount}
    >
      {children}
    </WorkspaceShell>
  );
}
