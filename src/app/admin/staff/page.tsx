import { StaffRolesManager } from "@/features/admin/components/StaffRolesManager";
import { SuperAdminRequiredNotice } from "@/features/admin/components/SuperAdminRequiredNotice";
import { listUsersForStaffManagement } from "@/features/admin/services/staffRoleService";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";

export default async function AdminStaffPage() {
  let actor;
  try {
    actor = await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      return (
        <SuperAdminRequiredNotice description="Only a Super Admin can promote or demote staff roles." />
      );
    }
    throw error;
  }

  const users = await listUsersForStaffManagement();

  return <StaffRolesManager initialUsers={users} currentUserId={actor.id} />;
}
