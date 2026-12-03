import Link from "next/link";
import { ShieldAlert } from "lucide-react";

interface SuperAdminRequiredNoticeProps {
  description: string;
}

export function SuperAdminRequiredNotice({
  description,
}: SuperAdminRequiredNoticeProps) {
  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDE8E8] text-[#B91C1C]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Super Admin Access Required
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {description}
          </p>
          <Link
            href="/admin"
            className="mt-4 inline-flex rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:opacity-90"
          >
            Back to Staff Console
          </Link>
        </div>
      </div>
    </section>
  );
}
