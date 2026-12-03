"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { BorrowRequestStatus } from "@prisma/client";
import { Check, X } from "lucide-react";
import {
  approveBorrowRequestAction,
  cancelBorrowRequestAction,
  rejectBorrowRequestAction,
} from "../actions/borrowingActions";
import { BorrowStatusBadge } from "./BorrowStatusBadge";

export interface StaffBorrowRequestRow {
  id: string;
  memberId: string;
  memberName: string | null;
  membershipNumber: string | null;
  bookId: string;
  bookTitle: string;
  shelfLocation: string;
  status: BorrowRequestStatus;
  allocatedCopyCode: string | null;
  holdExpiresAt: string | null;
  decisionReason: string | null;
  createdAt: string;
}

type FilterTab = "OPEN" | "PENDING" | "APPROVED" | "ALL";

interface AdminRequestsTableProps {
  requests: StaffBorrowRequestRow[];
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AdminRequestsTable({ requests }: AdminRequestsTableProps) {
  const [filter, setFilter] = useState<FilterTab>("OPEN");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredRequests = requests.filter((req) => {
    if (filter === "PENDING") return req.status === "PENDING";
    if (filter === "APPROVED") return req.status === "APPROVED";
    if (filter === "OPEN") {
      return req.status === "PENDING" || req.status === "APPROVED";
    }
    return true;
  });

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;
  const approvedCount = requests.filter((r) => r.status === "APPROVED").length;

  function resetPrompts() {
    setApprovingId(null);
    setRejectingId(null);
    setCancellingId(null);
    setRejectReason("");
  }

  function handleApprove(requestId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await approveBorrowRequestAction({ requestId });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      resetPrompts();
    });
  }

  function handleReject(requestId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await rejectBorrowRequestAction({
        requestId,
        reason: rejectReason,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      resetPrompts();
    });
  }

  function handleCancelHold(requestId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await cancelBorrowRequestAction({ requestId });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      resetPrompts();
    });
  }

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: "OPEN", label: `Open (${pendingCount + approvedCount})` },
    { key: "PENDING", label: `Pending (${pendingCount})` },
    { key: "APPROVED", label: `Approved Holds (${approvedCount})` },
    { key: "ALL", label: `All (${requests.length})` },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            Borrow Requests
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Approve requests to lock an available copy on hold, reject with a
            reason, or release expired/cancelled holds.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab.key
                  ? "bg-[var(--text-primary)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger-text)]"
        >
          {errorMessage}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Copy / Hold Expiry</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No borrow requests match this filter.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {req.memberName ?? "Unnamed Member"}
                      </p>
                      <p className="tabular-nums text-xs text-[var(--text-muted)]">
                        {req.membershipNumber ?? "No ID"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/books/${req.bookId}`}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-terracotta)]"
                      >
                        {req.bookTitle}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)]">
                        Shelf {req.shelfLocation}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <BorrowStatusBadge status={req.status} />
                      {req.decisionReason && (
                        <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                          {req.decisionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {req.allocatedCopyCode ? (
                        <div className="space-y-0.5 tabular-nums">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {req.allocatedCopyCode}
                          </p>
                          <p>Expires {formatDateTime(req.holdExpiresAt)}</p>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-xs text-[var(--text-secondary)]">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {req.status === "PENDING" && (
                        <>
                          {approvingId === req.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleApprove(req.id)}
                                className="cursor-pointer rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
                              >
                                Confirm Hold
                              </button>
                              <button
                                type="button"
                                onClick={resetPrompts}
                                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : rejectingId === req.id ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-2">
                              <label
                                htmlFor={`reject-req-${req.id}`}
                                className="sr-only"
                              >
                                Rejection reason
                              </label>
                              <input
                                id={`reject-req-${req.id}`}
                                type="text"
                                placeholder="Rejection reason..."
                                value={rejectReason}
                                onChange={(e) =>
                                  setRejectReason(e.target.value)
                                }
                                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-2 focus:outline-[var(--border-navy)]"
                              />
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleReject(req.id)}
                                className="cursor-pointer rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                Confirm Reject
                              </button>
                              <button
                                type="button"
                                onClick={resetPrompts}
                                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  resetPrompts();
                                  setApprovingId(req.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
                              >
                                <Check
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  resetPrompts();
                                  setRejectingId(req.id);
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                <X
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {req.status === "APPROVED" && (
                        <>
                          {cancellingId === req.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleCancelHold(req.id)}
                                className="cursor-pointer rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                              >
                                Release Copy
                              </button>
                              <button
                                type="button"
                                onClick={resetPrompts}
                                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => {
                                resetPrompts();
                                setCancellingId(req.id);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)] disabled:opacity-60"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Cancel Hold</span>
                            </button>
                          )}
                        </>
                      )}

                      {req.status !== "PENDING" &&
                        req.status !== "APPROVED" && (
                          <span className="text-xs text-[var(--text-muted)]">
                            —
                          </span>
                        )}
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
