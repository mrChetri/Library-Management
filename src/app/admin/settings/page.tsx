import { SuperAdminRequiredNotice } from "@/features/admin/components/SuperAdminRequiredNotice";
import { LibrarySettingsForm } from "@/features/settings/components/LibrarySettingsForm";
import { getLibrarySettings } from "@/features/settings/services/settingsService";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";

export default async function AdminSettingsPage() {
  try {
    await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      return (
        <SuperAdminRequiredNotice description="Only a Super Admin can update global library fine rates and hold expiry settings." />
      );
    }
    throw error;
  }

  const settings = await getLibrarySettings();

  return <LibrarySettingsForm initialSettings={settings} />;
}
