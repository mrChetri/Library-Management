"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { LoanStatus } from "@prisma/client";
import { Check, ClipboardCheck, RotateCcw, X } from "lucide-react";
import {
  confirmHandoverAction,
  confirmReturnAction,
} from "../actions/loanActions";
import type { ReturnCondition } from "../schemas/loanSchema";
import { LoanStatusBadge } from "./LoanStatusBadge";

export interface ReadyForHandoverRow {
  id: string;
  memberId: string;
  memberName: string | null;
  membershipNumber: string | null;
  bookId: string;
  bookTitle: string;
  shelfLocation: string;
  copyCode: string | null;
  holdExpiresAt: string | null;
}

export interface AdminLoanRow {
  id: string;
  memberId: string;
  memberName: string | null;
  membershipNumber: string | null;
  bookId: string;
  bookTitle: string;
  shelfLocation: string;
  copyCode: string;
  issuedAt: string;
  dueAt: string;
  returnedAt: string | null;
  status: LoanStatus;
  totalFineAmount: number;
}

type LoanFilterTab = "OPEN" | "OVERDUE" | "HISTORY" | "ALL";

interface AdminLoansManagerProps {
  readyRequests: ReadyForHandoverRow[];
  loans: AdminLoanRow[];
  nowIso: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    dateStyle: "medium",
  });
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AdminLoansManager({
  readyRequests,
  loans,
  nowIso,
}: AdminLoansManagerProps) {
  const nowMs = new Date(nowIso).getTime();

  const [filter, setFilter] = useState<LoanFilterTab>("OPEN");
  const [confirmingHandoverId, setConfirmingHandoverId] = useState<string | null>(
    null
  );
  const [returningLoanId, setReturningLoanId] = useState<string | null>(null);
  const [condition, setCondition] = useState<ReturnCondition>("NORMAL");
  const [manualFineInput, setManualFineInput] = useState("");
  const [manualFineReason, setManualFineReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const openLoans = loans.filter(
    (l) => l.status === "ACTIVE" || l.status === "OVERDUE"
  );
  const overdueLoans = openLoans.filter(
    (l) => l.status === "OVERDUE" || new Date(l.dueAt).getTime() < nowMs
  );

  const filteredLoans = loans.filter((loan) => {
    const isPastDue = new Date(loan.dueAt).getTime() < nowMs;
    if (filter === "OPEN") {
      return loan.status === "ACTIVE" || loan.status === "OVERDUE";
    }
    if (filter === "OVERDUE") {
      return (
        loan.status === "OVERDUE" ||
        (loan.status === "ACTIVE" && isPastDue)
      );
    }
    if (filter === "HISTORY") {
      return loan.status !== "ACTIVE" && loan.status !== "OVERDUE";
    }
    return true;
  });

  function resetPrompts() {
    setConfirmingHandoverId(null);
    setReturningLoanId(null);
    setCondition("NORMAL");
    setManualFineInput("");
    setManualFineReason("");
  }

  function handleConfirmHandover(borrowRequestId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const result = await confirmHandoverAction({ borrowRequestId });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      resetPrompts();
      setSuccessMessage("Physical handover confirmed and 14-day loan started.");
    });
  }

  function handleConfirmReturn(loanId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedAmount =
      manualFineInput.trim() === "" ? 0 : Number(manualFineInput.trim());

    if (!Number.isInteger(parsedAmount) || parsedAmount < 0) {
      setErrorMessage("Manual fine amount must be a whole non-negative number.");
      return;
    }

    if (parsedAmount > 0 && !manualFineReason.trim()) {
      setErrorMessage("A reason is required when assessing a manual fine.");
      return;
    }

    startTransition(async () => {
      const result = await confirmReturnAction({
        loanId,
        condition,
        manualFineAmount: parsedAmount > 0 ? parsedAmount : undefined,
        manualFineReason:
          parsedAmount > 0 ? manualFineReason.trim() : undefined,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      resetPrompts();
      setSuccessMessage("Book return recorded.");
    });
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
          Loans &amp; Physical Handovers
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Issue held copies at the desk and process book returns with condition
          and fine assessment.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] px-4 py-3 text-sm font-medium text-[var(--status-danger-text)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--status-success-text)]/20 bg-[var(--status-success-bg)] px-4 py-3 text-sm font-medium text-[var(--status-success-text)]"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Ready for Physical Handover */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck
            className="h-5 w-5 text-[var(--accent-terracotta)]"
            aria-hidden="true"
          />
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Ready for Physical Handover ({readyRequests.length})
          </h2>
        </div>

        {readyRequests.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-secondary)]">
            No approved holds are currently waiting for desk pickup.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Held Copy</th>
                  <th className="px-4 py-3">Hold Expires</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {readyRequests.map((req) => {
                  const isConfirming = confirmingHandoverId === req.id;
                  return (
                    <tr key={req.id} className="hover:bg-[var(--bg-blush)]/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {req.memberName ?? "Unnamed Member"}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {req.membershipNumber ?? "No ID"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/books/${req.bookId}`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-terracotta)] hover:underline"
                        >
                          {req.bookTitle}
                        </Link>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Shelf {req.shelfLocation}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                        {req.copyCode ?? "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDateTime(req.holdExpiresAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              Issue copy {req.copyCode}?
                            </span>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleConfirmHandover(req.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={resetPrompts}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-blush)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              resetPrompts();
                              setConfirmingHandoverId(req.id);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-50"
                          >
                            Confirm Handover
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active, Overdue & Historical Loans */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Loan Records
          </h2>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "OPEN", label: `Active (${openLoans.length})` },
                { key: "OVERDUE", label: `Overdue (${overdueLoans.length})` },
                { key: "HISTORY", label: "Returned / Lost" },
                { key: "ALL", label: `All (${loans.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.key
                    ? "bg-[var(--text-primary)] text-white"
                    : "border border-[var(--border-subtle)] bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-blush)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredLoans.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-8 text-center text-sm text-[var(--text-secondary)]">
            No loan records match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Book &amp; Copy</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Due / Returned</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Fines</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredLoans.map((loan) => {
                  const isOpen =
                    loan.status === "ACTIVE" || loan.status === "OVERDUE";
                  const isPastDue =
                    isOpen && new Date(loan.dueAt).getTime() < nowMs;
                  const isReturning = returningLoanId === loan.id;

                  return (
                    <tr key={loan.id} className="align-top hover:bg-[var(--bg-blush)]/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {loan.memberName ?? "Unnamed Member"}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {loan.membershipNumber ?? "No ID"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/books/${loan.bookId}`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-terracotta)] hover:underline"
                        >
                          {loan.bookTitle}
                        </Link>
                        <p className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {loan.copyCode} • Shelf {loan.shelfLocation}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(loan.issuedAt)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <p
                          className={
                            isPastDue
                              ? "font-semibold text-[var(--status-danger-text)]"
                              : "text-[var(--text-primary)]"
                          }
                        >
                          Due {formatDate(loan.dueAt)}
                        </p>
                        {loan.returnedAt ? (
                          <p className="text-xs text-[var(--text-secondary)]">
                            Returned {formatDate(loan.returnedAt)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <LoanStatusBadge
                          status={loan.status}
                          isPastDue={isPastDue}
                        />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-primary)]">
                        {loan.totalFineAmount > 0
                          ? `₹${loan.totalFineAmount}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isOpen ? (
                          isReturning ? (
                            <div className="ml-auto w-72 space-y-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-blush)]/60 p-3 text-left">
                              <p className="text-xs font-semibold text-[var(--text-primary)]">
                                Return Assessment
                              </p>
                              <div>
                                <label
                                  htmlFor={`condition-${loan.id}`}
                                  className="block text-xs font-medium text-[var(--text-secondary)]"
                                >
                                  Book Condition
                                </label>
                                <select
                                  id={`condition-${loan.id}`}
                                  value={condition}
                                  onChange={(e) =>
                                    setCondition(e.target.value as ReturnCondition)
                                  }
                                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                                >
                                  <option value="NORMAL">
                                    Normal (Mark Available)
                                  </option>
                                  <option value="DAMAGED">
                                    Damaged (Send to Maintenance)
                                  </option>
                                  <option value="LOST">
                                    Lost (Mark Copy Lost)
                                  </option>
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor={`fine-amount-${loan.id}`}
                                  className="block text-xs font-medium text-[var(--text-secondary)]"
                                >
                                  Optional Damage / Lost Fine (₹)
                                </label>
                                <input
                                  id={`fine-amount-${loan.id}`}
                                  type="number"
                                  min={0}
                                  step={1}
                                  placeholder="0"
                                  value={manualFineInput}
                                  onChange={(e) =>
                                    setManualFineInput(e.target.value)
                                  }
                                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs tabular-nums text-[var(--text-primary)]"
                                />
                              </div>

                              {Number(manualFineInput) > 0 ? (
                                <div>
                                  <label
                                    htmlFor={`fine-reason-${loan.id}`}
                                    className="block text-xs font-medium text-[var(--text-secondary)]"
                                  >
                                    Fine Reason (required)
                                  </label>
                                  <input
                                    id={`fine-reason-${loan.id}`}
                                    type="text"
                                    placeholder="e.g. Torn cover pages"
                                    value={manualFineReason}
                                    onChange={(e) =>
                                      setManualFineReason(e.target.value)
                                    }
                                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                                  />
                                </div>
                              ) : null}

                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={resetPrompts}
                                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-blush)]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleConfirmReturn(loan.id)}
                                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${
                                    condition === "LOST"
                                      ? "bg-[var(--status-danger-text)] hover:opacity-90"
                                      : "bg-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta-hover)]"
                                  }`}
                                >
                                  Confirm Return
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => {
                                resetPrompts();
                                setReturningLoanId(loan.id);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--text-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)] disabled:opacity-50"
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Process Return
                            </button>
                          )
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">
                            Closed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
