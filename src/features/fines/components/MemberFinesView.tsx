"use client";

import Link from "next/link";
import type { FineStatus, FineType, PaymentMethod } from "@prisma/client";
import { AlertTriangle, CheckCircle2, IndianRupee, Receipt } from "lucide-react";
import { FineStatusBadge } from "./FineStatusBadge";

export interface MemberFinePaymentInfo {
  id: string;
  amount: number;
  paymentMethod: PaymentMethod;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  receivedByName: string | null;
}

export interface MemberFineRow {
  id: string;
  loanId: string;
  bookId: string;
  bookTitle: string;
  copyCode: string;
  type: FineType;
  amount: number;
  overdueDays: number | null;
  reason: string | null;
  status: FineStatus;
  waiveReason: string | null;
  waivedAt: string | null;
  waivedByName: string | null;
  createdAt: string;
  payment: MemberFinePaymentInfo | null;
}

interface MemberFinesViewProps {
  fines: MemberFineRow[];
}

const FINE_TYPE_LABELS: Record<FineType, string> = {
  OVERDUE: "Overdue",
  DAMAGE: "Damage",
  LOST: "Lost Book",
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  UPI_OFFLINE: "UPI (Offline)",
  OTHER: "Other",
};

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

export function MemberFinesView({ fines }: MemberFinesViewProps) {
  const unpaidFines = fines.filter((fine) => fine.status === "UNPAID");
  const unpaidTotal = unpaidFines.reduce((sum, fine) => sum + fine.amount, 0);
  const paidTotal = fines
    .filter((fine) => fine.status === "PAID")
    .reduce((sum, fine) => sum + fine.amount, 0);
  const paymentHistory = fines
    .filter((fine) => fine.payment !== null)
    .sort((a, b) => {
      const aTime = a.payment ? new Date(a.payment.paidAt).getTime() : 0;
      const bTime = b.payment ? new Date(b.payment.paidAt).getTime() : 0;
      return bTime - aTime;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            Fines &amp; Payments
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review library fine assessments and offline payment receipts.
          </p>
        </div>
        <Link
          href="/member/loans"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-navy)] bg-white px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)]"
        >
          <span>View My Loans</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Unpaid Balance
          </p>
          <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            ₹{unpaidTotal}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {unpaidFines.length} unpaid fine{unpaidFines.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Total Paid
          </p>
          <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            ₹{paidTotal}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {paymentHistory.length} offline receipt
            {paymentHistory.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Settlement Desk
          </p>
          <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
            Offline at Library Desk
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Fines are settled in full via Cash or offline UPI.
          </p>
        </div>
      </div>

      {unpaidTotal > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] p-4 text-sm text-[var(--status-danger-text)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              You have{" "}
              <span className="tabular-nums">₹{unpaidTotal}</span> in unpaid
              fines.
            </p>
            <p className="mt-0.5">
              Please settle unpaid fines at the library desk. New borrow
              requests are paused until all unpaid fines are cleared.
            </p>
          </div>
        </div>
      ) : null}

      {/* Fine Assessments List */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
          Fine Assessments ({fines.length})
        </h2>

        {fines.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-8 text-center">
            <CheckCircle2
              className="mx-auto h-8 w-8 text-[var(--status-success-text)]"
              aria-hidden="true"
            />
            <p className="mt-3 font-medium text-[var(--text-primary)]">
              No fines on your account
            </p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Returning books on time keeps your borrowing record clear.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Book &amp; Copy</th>
                  <th className="px-4 py-3">Type &amp; Details</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {fines.map((fine) => (
                  <tr key={fine.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/books/${fine.bookId}`}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-terracotta)] hover:underline"
                      >
                        {fine.bookTitle}
                      </Link>
                      <p className="mt-0.5 text-xs tabular-nums text-[var(--text-muted)]">
                        Copy {fine.copyCode}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      <p className="font-medium text-[var(--text-primary)]">
                        {FINE_TYPE_LABELS[fine.type]}
                        {fine.overdueDays ? (
                          <span className="ml-1.5 text-xs font-normal tabular-nums text-[var(--text-muted)]">
                            ({fine.overdueDays} day
                            {fine.overdueDays === 1 ? "" : "s"} overdue)
                          </span>
                        ) : null}
                      </p>
                      {fine.reason ? (
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {fine.reason}
                        </p>
                      ) : null}
                      {fine.status === "WAIVED" && fine.waiveReason ? (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Waived: {fine.waiveReason} (
                          {formatDate(fine.waivedAt)})
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                      {formatDate(fine.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--text-primary)]">
                      ₹{fine.amount}
                    </td>
                    <td className="px-4 py-3">
                      <FineStatusBadge status={fine.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Offline Payment History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Receipt
            className="h-5 w-5 text-[var(--text-primary)]"
            aria-hidden="true"
          />
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Payment History ({paymentHistory.length})
          </h2>
        </div>

        {paymentHistory.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-secondary)]">
            <IndianRupee
              className="mx-auto h-6 w-6 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-2">No offline payments recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Paid On</th>
                  <th className="px-4 py-3">Book &amp; Fine</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference / Notes</th>
                  <th className="px-4 py-3">Received By</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {paymentHistory.map((fine) => {
                  const payment = fine.payment!;
                  return (
                    <tr
                      key={payment.id}
                      className="align-top hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                        {formatDateTime(payment.paidAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">
                          {fine.bookTitle}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {FINE_TYPE_LABELS[fine.type]} • Copy {fine.copyCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-primary)]">
                        {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {payment.reference ? (
                          <p className="font-medium text-[var(--text-primary)]">
                            Ref: {payment.reference}
                          </p>
                        ) : null}
                        {payment.notes ? <p>{payment.notes}</p> : null}
                        {!payment.reference && !payment.notes ? "—" : null}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-secondary)]">
                        {payment.receivedByName ?? "Library Staff"}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--status-success-text)]">
                        ₹{payment.amount}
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
