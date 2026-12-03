import { requireStaff } from "@/shared/auth/guards";
import { MembersDirectoryTable } from "@/features/members/components/MembersDirectoryTable";
import { listManagedMembers } from "@/features/members/services/memberService";

export default async function AdminMembersPage() {
  await requireStaff();
  const members = await listManagedMembers();

  return (
    <MembersDirectoryTable
      members={members.map((member) => ({
        id: member.id,
        fullName: member.fullName,
        phoneNumber: member.phoneNumber,
        membershipNumber: member.membershipNumber,
        membershipStatus: member.membershipStatus,
        suspendedReason: member.suspendedReason,
      }))}
    />
  );
}
