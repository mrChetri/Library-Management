import { AdminReportsDashboard } from "@/features/admin/components/AdminReportsDashboard";
import { getOperationalReports } from "@/features/admin/services/reportsService";
import { requireStaff } from "@/shared/auth/guards";

export default async function AdminDashboardPage() {
  const profile = await requireStaff();
  const reports = await getOperationalReports();

  return <AdminReportsDashboard reports={reports} staffRole={profile.role} />;
}
