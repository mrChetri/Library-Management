import { AuditLogTable } from "@/features/admin/components/AuditLogTable";
import { SuperAdminRequiredNotice } from "@/features/admin/components/SuperAdminRequiredNotice";
import { listRecentAuditLogs } from "@/features/admin/services/auditQueryService";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";

export default async function AdminAuditPage() {
  try {
    await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      return (
        <SuperAdminRequiredNotice description="Only a Super Admin can view the immutable library audit log." />
      );
    }
    throw error;
  }

  const logs = await listRecentAuditLogs(50);

  return <AuditLogTable logs={logs} />;
}
