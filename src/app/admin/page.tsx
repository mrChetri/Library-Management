import { requireStaff } from "@/shared/auth/guards";

export default async function AdminDashboardPage() {
  const profile = await requireStaff();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          Staff Console Ready
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Signed in as{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {profile.role}
          </span>
          .
        </p>
      </section>
    </div>
  );
}
