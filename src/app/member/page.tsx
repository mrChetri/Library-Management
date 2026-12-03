import { requireUserProfile } from "@/shared/auth/guards";

export default async function MemberOverviewPage() {
  const profile = await requireUserProfile();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          Membership Status
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Current status:{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {profile.membershipStatus}
          </span>
        </p>
      </section>
    </div>
  );
}
