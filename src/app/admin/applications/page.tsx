import { requireStaff } from "@/shared/auth/guards";
import { ApplicationsReviewTable } from "@/features/members/components/ApplicationsReviewTable";
import { listPendingApplications } from "@/features/members/services/memberService";

export default async function AdminApplicationsPage() {
  await requireStaff();
  const applications = await listPendingApplications();

  return (
    <ApplicationsReviewTable
      applications={applications.map((applicant) => ({
        id: applicant.id,
        fullName: applicant.fullName,
        phoneNumber: applicant.phoneNumber,
        address: applicant.address,
        updatedAt: applicant.updatedAt.toISOString(),
      }))}
    />
  );
}
