import Link from "next/link";
import type { UserProfile } from "@prisma/client";
import { BookOpen, CheckCircle2 } from "lucide-react";

interface DigitalMemberCardProps {
  profile: UserProfile;
}

export function DigitalMemberCard({ profile }: DigitalMemberCardProps) {
  if (profile.membershipStatus !== "APPROVED" || !profile.membershipNumber) {
    return (
      <section className="max-w-xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          Digital Member Card Unavailable
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Your digital membership card is issued once your library membership
          application is approved.
        </p>
        <Link
          href="/member"
          className="mt-4 inline-flex rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
        >
          Check Membership Status
        </Link>
      </section>
    );
  }

  return (
    <div className="max-w-lg space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--border-navy)] bg-[var(--text-primary)] text-white shadow-md">
        {/* Terracotta Top Accent */}
        <div className="h-2 bg-[var(--accent-terracotta)]" />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-terracotta)] text-white">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-sm font-bold tracking-wide">
                  Civic Reading Room
                </p>
                <p className="text-xs text-slate-300">Official Member Card</p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--status-success-text)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>APPROVED</span>
            </span>
          </div>

          <div className="mt-8">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Member Name
            </p>
            <p className="font-heading mt-1 text-2xl font-bold">
              {profile.fullName}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
                Membership Number
              </p>
              <p className="mt-1 font-mono text-lg font-bold tracking-wider tabular-nums text-white">
                {profile.membershipNumber}
              </p>
            </div>
            <p className="text-xs text-slate-300">
              Present this card at the library desk for book pickup.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
