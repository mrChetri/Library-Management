import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { getCurrentUserProfile } from "@/shared/auth/guards";
import { PublicShell } from "@/shared/components/PublicShell";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isClerkEnabled = isClerkConfigured();
  const profile = isClerkEnabled ? await getCurrentUserProfile() : null;

  return (
    <PublicShell
      isClerkEnabled={isClerkEnabled}
      isSignedIn={Boolean(profile)}
      userRole={profile?.role ?? null}
    >
      {children}
    </PublicShell>
  );
}
