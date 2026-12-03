import { requireUserProfile } from "@/shared/auth/guards";
import { DigitalMemberCard } from "@/features/members/components/DigitalMemberCard";

export default async function MemberProfilePage() {
  const profile = await requireUserProfile();

  return <DigitalMemberCard profile={profile} />;
}
