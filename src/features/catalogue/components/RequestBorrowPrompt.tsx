import Link from "next/link";
import { BookOpen } from "lucide-react";

interface RequestBorrowPromptProps {
  bookTitle: string;
  availableCopiesCount: number;
  isSignedIn: boolean;
}

export function RequestBorrowPrompt({
  bookTitle,
  availableCopiesCount,
  isSignedIn,
}: RequestBorrowPromptProps) {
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
