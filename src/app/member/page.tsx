import { requireUserProfile } from "@/shared/auth/guards";
import { MemberOverviewView } from "@/features/members/components/MemberOverviewView";

export default async function MemberOverviewPage() {
  const profile = await requireUserProfile();

  return <MemberOverviewView profile={profile} />;
}
