"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { BorrowRequestStatus } from "@prisma/client";
import { AlertCircle, CheckCircle2, Clock, X } from "lucide-react";
import { cancelBorrowRequestAction } from "../actions/borrowingActions";
import type { MemberBorrowingSummary } from "../services/eligibilityService";
import { BorrowStatusBadge } from "./BorrowStatusBadge";

export interface MemberBorrowRequestRow {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  shelfLocation: string;
  status: BorrowRequestStatus;
  allocatedCopyCode: string | null;
  holdExpiresAt: string | null;
  decisionReason: string | null;
  createdAt: string;
}

interface MemberRequestsViewProps {
  summary: MemberBorrowingSummary;
  requests: MemberBorrowRequestRow[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function MemberRequestsView({
  summary,
  requests,
}: MemberRequestsViewProps) {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const openRequests = requests.filter(
    (req) => req.status === "PENDING" || req.status === "APPROVED"
  );
  const pastRequests = requests.filter(
    (req) => req.status !== "PENDING" && req.status !== "APPROVED"
  );

  const loansAndHoldsUsed =
    summary.activeLoansCount + summary.approvedHoldsCount;
  const openRequestsUsed =
    summary.pendingRequestsCount + summary.approvedHoldsCount;

  function handleConfirmCancel(requestId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await cancelBorrowRequestAction({ requestId });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      setConfirmCancelId(null);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            Borrow Requests
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track pending approvals, 2-day pickup holds, and past request
            history.
          </p>
        </div>
        <Link
          href="/catalogue"
          className="inline-flex rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
        >
          Browse Catalogue
        </Link>
      </div>

      {/* Eligibility & Limits Banner */}
      <section
        aria-label="Borrowing Eligibility"
        className={`rounded-xl border p-4 ${
          summary.eligible
            ? "border-[var(--border-subtle)] bg-[var(--bg-blush)]"
            : "border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {summary.eligible ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success-text)]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-danger-text)]"
                aria-hidden="true"
              />
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {summary.eligible
                  ? "Your account is eligible to request books."
                  : "Borrowing is currently blocked"}
              </p>
              {!summary.eligible && summary.reasons.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-[var(--status-danger-text)]">
                  {summary.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2">
              <span className="text-[var(--text-muted)]">Loans &amp; Holds</span>
              <p className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
                {loansAndHoldsUsed} / 3
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2">
              <span className="text-[var(--text-muted)]">Open Requests</span>
              <p className="mt-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
                {openRequestsUsed} / 5
              </p>
            </div>
          </div>
        </div>
      </section>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger-text)]"
        >
          {errorMessage}
        </p>
      )}

      {/* Open Requests */}
      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Open Requests ({openRequests.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Hold Details</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {openRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    You have no open borrow requests.
                  </td>
                </tr>
              ) : (
                openRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/books/${req.bookId}`}
                        className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-terracotta)]"
                      >
                        {req.bookTitle}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)]">
                        {req.bookAuthor} • Shelf {req.shelfLocation}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <BorrowStatusBadge status={req.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {req.status === "APPROVED" ? (
                        <div className="space-y-0.5">
                          <p className="font-semibold tabular-nums text-[var(--text-primary)]">
                            Copy: {req.allocatedCopyCode ?? "Assigned"}
                          </p>
                          <p className="inline-flex items-center gap-1 tabular-nums text-[var(--status-warning-text)]">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Collect by {formatDateTime(req.holdExpiresAt)}
                            </span>
                          </p>
                        </div>
                      ) : (
                        <span className="text-[var(--text-muted)]">
                          Awaiting librarian review
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-xs text-[var(--text-secondary)]">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {confirmCancelId === req.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleConfirmCancel(req.id)}
                            className="cursor-pointer rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            Confirm Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setConfirmCancelId(req.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)] disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Past Requests */}
      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Request History ({pastRequests.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3">Requested</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {pastRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No past borrow requests yet.
                  </td>
                </tr>
              ) : (
                pastRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/books/${req.bookId}`}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-terracotta)]"
                      >
                        {req.bookTitle}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)]">
                        {req.bookAuthor}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <BorrowStatusBadge status={req.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {req.decisionReason ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-xs text-[var(--text-secondary)]">
                      {formatDateTime(req.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
