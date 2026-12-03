"use client";

import Link from "next/link";
import type { FineStatus, FineType, LoanStatus } from "@prisma/client";
import { AlertTriangle, BookOpen, CalendarClock, CheckCircle2 } from "lucide-react";
import { LoanStatusBadge } from "./LoanStatusBadge";

export interface MemberLoanFineRow {
  id: string;
  type: FineType;
  amount: number;
  status: FineStatus;
  reason: string | null;
}

export interface MemberLoanRow {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  shelfLocation: string;
  copyCode: string;
  issuedAt: string;
  dueAt: string;
  returnedAt: string | null;
  status: LoanStatus;
  fines: MemberLoanFineRow[];
}

interface MemberLoansViewProps {
  loans: MemberLoanRow[];
  nowIso: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    dateStyle: "medium",
  });
}

export function MemberLoansView({ loans, nowIso }: MemberLoansViewProps) {
  const nowMs = new Date(nowIso).getTime();

  const activeLoans = loans.filter(
    (loan) => loan.status === "ACTIVE" || loan.status === "OVERDUE"
  );
  const pastLoans = loans.filter(
    (loan) => loan.status !== "ACTIVE" && loan.status !== "OVERDUE"
  );

  const overdueCount = activeLoans.filter(
    (loan) =>
      loan.status === "OVERDUE" || new Date(loan.dueAt).getTime() < nowMs
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            My Loans
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track your currently borrowed books, 14-day due dates, and past
            borrowing history.
          </p>
        </div>
        <Link
          href="/catalogue"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Browse Catalogue</span>
        </Link>
      </div>

      {overdueCount > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger-text)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              You have {overdueCount} overdue loan{overdueCount > 1 ? "s" : ""}.
            </p>
            <p className="mt-0.5">
              Please return overdue books to the library desk as soon as
              possible. New borrow requests are paused until overdue items are
              returned.
            </p>
          </div>
        </div>
      ) : null}

      {/* Active Loans */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Active Loans ({activeLoans.length})
          </h2>
        </div>

        {activeLoans.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-8 text-center">
            <CalendarClock
              className="mx-auto h-8 w-8 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 font-medium text-[var(--text-primary)]">
              No active loans right now
            </p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Browse the catalogue to request a book, or check your approved
              holds ready for pickup.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/catalogue"
                className="rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
              >
                Explore Books
              </Link>
              <Link
                href="/member/requests"
                className="rounded-lg border border-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
              >
                View Borrow Requests
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Copy Code</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {activeLoans.map((loan) => {
                  const isPastDue = new Date(loan.dueAt).getTime() < nowMs;
                  return (
                    <tr key={loan.id} className="hover:bg-[var(--bg-blush)]/40">
                      <td className="px-4 py-3">
                        <Link
                          href={`/books/${loan.bookId}`}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-terracotta)] hover:underline"
                        >
                          {loan.bookTitle}
                        </Link>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {loan.bookAuthor} • Shelf {loan.shelfLocation}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                        {loan.copyCode}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(loan.issuedAt)}
                      </td>
                      <td
                        className={`px-4 py-3 font-medium tabular-nums ${
                          isPastDue
                            ? "text-[var(--status-danger-text)]"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {formatDate(loan.dueAt)}
                      </td>
                      <td className="px-4 py-3">
                        <LoanStatusBadge
                          status={loan.status}
                          isPastDue={isPastDue}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Borrowing History */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          Borrowing History ({pastLoans.length})
        </h2>

        {pastLoans.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-secondary)]">
            <CheckCircle2
              className="mx-auto mb-2 h-6 w-6 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            No completed loans yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Copy Code</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Returned</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Fines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pastLoans.map((loan) => {
                  const totalFines = loan.fines.reduce(
                    (sum, fine) => sum + fine.amount,
                    0
                  );
                  return (
                    <tr key={loan.id} className="hover:bg-[var(--bg-blush)]/40">
                      <td className="px-4 py-3">
                        <Link
                          href={`/books/${loan.bookId}`}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-terracotta)] hover:underline"
                        >
                          {loan.bookTitle}
                        </Link>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {loan.bookAuthor}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)]">
                        {loan.copyCode}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(loan.issuedAt)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(loan.returnedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <LoanStatusBadge status={loan.status} />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-primary)]">
                        {totalFines > 0 ? `₹${totalFines}` : "—"}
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
