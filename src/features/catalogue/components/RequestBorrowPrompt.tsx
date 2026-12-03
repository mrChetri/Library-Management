"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { MembershipStatus } from "@prisma/client";
import { AlertCircle, BookOpen, CheckCircle2 } from "lucide-react";
import type { BorrowEligibilityResult } from "@/shared/types/borrowing";

interface RequestBorrowPromptProps {
  bookId: string;
  bookTitle: string;
  availableCopiesCount: number;
  isSignedIn: boolean;
  membershipStatus?: MembershipStatus | null;
  eligibility?: BorrowEligibilityResult | null;
  onSubmitBorrowRequest?: (
    input: { bookId: string }
  ) => Promise<{ ok: true; data?: unknown } | { ok: false; error: string }>;
}

export function RequestBorrowPrompt({
  bookId,
  bookTitle,
  availableCopiesCount,
  isSignedIn,
  membershipStatus,
  eligibility,
  onSubmitBorrowRequest,
}: RequestBorrowPromptProps) {
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (availableCopiesCount === 0) {
    return (
      <div className="mt-6">
        <button
          type="button"
          disabled
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-semibold text-white opacity-50"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>No Copies Available</span>
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="mt-6 rounded-xl border border-[var(--status-success-text)]/20 bg-[var(--status-success-bg)] p-4 text-sm"
      >
        <div className="flex items-start gap-2.5">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-success-text)]"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <p className="font-semibold text-[var(--status-success-text)]">
              Borrow request submitted for {bookTitle}.
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              A librarian will review your request and reserve a copy for a
              2-day pickup window.
            </p>
            <Link
              href="/member/requests"
              className="inline-flex rounded-lg bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              View My Borrow Requests
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isSignedIn && membershipStatus === "APPROVED") {
    if (eligibility && !eligibility.eligible) {
      return (
        <div
          role="status"
          className="mt-6 rounded-xl border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] p-4 text-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-danger-text)]"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="font-semibold text-[var(--status-danger-text)]">
                Cannot request this book right now
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-xs text-[var(--status-danger-text)]">
                {eligibility.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <Link
                href="/member/requests"
                className="inline-flex rounded-lg bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Manage My Requests
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="mt-6 space-y-3">
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setErrorMessage(null);
            startTransition(async () => {
              if (!onSubmitBorrowRequest) {
                setErrorMessage("Borrowing action is unavailable.");
                return;
              }
              const result = await onSubmitBorrowRequest({ bookId });
              if (!result.ok) {
                setErrorMessage(result.error);
                return;
              }
              setSubmitted(true);
            });
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>{isPending ? "Submitting Request..." : "Request to Borrow"}</span>
        </button>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-xs font-medium text-[var(--status-danger-text)]"
          >
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  return (
    <details className="mt-6">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        <span>Request to Borrow</span>
      </summary>

      <div
        role="status"
        className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-4 text-sm"
      >
        {isSignedIn ? (
          <div className="space-y-3">
            <p className="font-medium text-[var(--text-primary)]">
              To borrow <span className="font-semibold">{bookTitle}</span>,
              ensure your library membership is approved in the Member Portal.
            </p>
            <Link
              href="/member"
              className="inline-flex rounded-lg bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Go to Member Portal
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-medium text-[var(--text-primary)]">
              Sign in or apply for library membership to request{" "}
              <span className="font-semibold">{bookTitle}</span>.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/sign-in"
                className="inline-flex rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex rounded-lg border border-[var(--text-primary)] bg-white px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/80"
              >
                Apply for Membership
              </Link>
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
