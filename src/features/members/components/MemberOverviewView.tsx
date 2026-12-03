import Link from "next/link";
import type { UserProfile } from "@prisma/client";
import { AlertCircle, CheckCircle2, Clock, IdCard } from "lucide-react";
import { MembershipApplicationForm } from "./MembershipApplicationForm";

interface MemberOverviewViewProps {
  profile: UserProfile;
}

export function MemberOverviewView({ profile }: MemberOverviewViewProps) {
  if (profile.membershipStatus === "NONE") {
    return (
      <section className="max-w-2xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--text-primary)]">
          Apply for Library Membership
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Submit your contact details below. Once a librarian approves your
          application, you will receive your digital membership card and can
          request books.
        </p>
        <MembershipApplicationForm />
      </section>
    );
  }

  if (profile.membershipStatus === "PENDING") {
    return (
      <section className="max-w-2xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-warning-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-warning-text)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PENDING REVIEW</span>
          </span>
        </div>
        <h2 className="font-heading mt-4 text-xl font-semibold text-[var(--text-primary)]">
          Your Membership Application is Awaiting Review
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          A librarian will review your details shortly. Once approved, your
          digital library card will appear here.
        </p>
        <dl className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
          <div className="flex gap-2">
            <dt className="font-medium text-[var(--text-muted)]">Name:</dt>
            <dd className="text-[var(--text-primary)]">{profile.fullName}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-[var(--text-muted)]">Phone:</dt>
            <dd className="text-[var(--text-primary)]">{profile.phoneNumber}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-medium text-[var(--text-muted)]">Address:</dt>
            <dd className="text-[var(--text-primary)]">{profile.address}</dd>
          </div>
        </dl>
      </section>
    );
  }

  if (profile.membershipStatus === "REJECTED") {
    return (
      <section className="max-w-2xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-danger-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-danger-text)]">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>APPLICATION REJECTED</span>
        </span>
        <h2 className="font-heading mt-4 text-xl font-semibold text-[var(--text-primary)]">
          Update Your Details & Re-apply
        </h2>
        {profile.rejectionReason && (
          <div className="mt-3 rounded-lg border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] p-3.5 text-sm text-[var(--status-danger-text)]">
            <span className="font-semibold">Reason:</span>{" "}
            {profile.rejectionReason}
          </div>
        )}
        <MembershipApplicationForm
          initialFullName={profile.fullName ?? ""}
          initialPhoneNumber={profile.phoneNumber ?? ""}
          initialAddress={profile.address ?? ""}
          submitLabel="Re-submit Application"
        />
      </section>
    );
  }

  if (profile.membershipStatus === "SUSPENDED") {
    return (
      <section className="max-w-2xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-neutral-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-neutral-text)]">
          <span>SUSPENDED</span>
        </span>
        <h2 className="font-heading mt-4 text-xl font-semibold text-[var(--text-primary)]">
          Membership Temporarily Suspended
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          New borrowing requests are paused while your membership is suspended.
          Please visit the library desk to resolve any outstanding items.
        </p>
        {profile.suspendedReason && (
          <p className="mt-3 rounded-lg bg-[var(--bg-blush)] p-3 text-sm text-[var(--text-primary)]">
            <span className="font-semibold">Note:</span>{" "}
            {profile.suspendedReason}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="max-w-2xl rounded-xl border border-[var(--border-subtle)] bg-white p-6">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-success-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-success-text)]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>APPROVED MEMBER</span>
      </span>
      <h2 className="font-heading mt-4 text-xl font-semibold text-[var(--text-primary)]">
        Welcome, {profile.fullName}
      </h2>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
        Membership ID:{" "}
        <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
          {profile.membershipNumber}
        </span>
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/member/profile"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <IdCard className="h-4 w-4" aria-hidden="true" />
          <span>View Digital Member Card</span>
        </Link>
        <Link
          href="/catalogue"
          className="inline-flex items-center rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
        >
          Browse Catalogue
        </Link>
      </div>
    </section>
  );
}
