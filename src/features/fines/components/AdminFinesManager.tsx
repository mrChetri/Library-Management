"use client";

import { useState, useTransition } from "react";
import type { FineStatus, FineType, PaymentMethod } from "@prisma/client";
import { Check, IndianRupee, Search, ShieldAlert, X } from "lucide-react";
import {
  recordFinePaymentAction,
  waiveFineAction,
} from "../actions/fineActions";
import { FineStatusBadge } from "./FineStatusBadge";

export interface AdminFinePaymentInfo {
  id: string;
  amount: number;
  paymentMethod: PaymentMethod;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  receivedByName: string | null;
}

export interface AdminFineRow {
  id: string;
  memberId: string;
  memberName: string | null;
  memberEmail: string | null;
  membershipNumber: string | null;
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
  payment: AdminFinePaymentInfo | null;
}

type FineFilterTab = "UNPAID" | "PAID" | "WAIVED" | "ALL";

interface AdminFinesManagerProps {
  fines: AdminFineRow[];
  isSuperAdmin: boolean;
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

export function AdminFinesManager({
  fines,
  isSuperAdmin,
}: AdminFinesManagerProps) {
  const [filter, setFilter] = useState<FineFilterTab>("UNPAID");
  const [searchQuery, setSearchQuery] = useState("");
  const [payingFineId, setPayingFineId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [waivingFineId, setWaivingFineId] = useState<string | null>(null);
  const [waiveReason, setWaiveReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const unpaidFines = fines.filter((f) => f.status === "UNPAID");
  const paidFines = fines.filter((f) => f.status === "PAID");
  const waivedFines = fines.filter((f) => f.status === "WAIVED");

  const unpaidTotal = unpaidFines.reduce((sum, f) => sum + f.amount, 0);
  const paidTotal = paidFines.reduce((sum, f) => sum + f.amount, 0);
  const waivedTotal = waivedFines.reduce((sum, f) => sum + f.amount, 0);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFines = fines.filter((fine) => {
    if (filter !== "ALL" && fine.status !== filter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      fine.memberName,
      fine.memberEmail,
      fine.membershipNumber,
      fine.bookTitle,
      fine.copyCode,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  function resetForms() {
    setPayingFineId(null);
    setPaymentMethod("CASH");
    setReference("");
    setNotes("");
    setWaivingFineId(null);
    setWaiveReason("");
  }

  function handleRecordPayment(fineId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const result = await recordFinePaymentAction({
        fineId,
        paymentMethod,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setSuccessMessage("Offline fine payment recorded and fine marked as PAID.");
      resetForms();
    });
  }

  function handleWaiveFine(fineId: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    startTransition(async () => {
      const result = await waiveFineAction({
        fineId,
        waiveReason,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setSuccessMessage("Fine waived and logged in the audit trail.");
      resetForms();
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
          Offline Fine Payments
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Record full offline fine settlements at the library desk
          {isSuperAdmin ? " or waive fines with a required reason." : "."}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Unpaid Fines
          </p>
          <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--status-danger-text)]">
            ₹{unpaidTotal}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {unpaidFines.length} awaiting settlement
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Collected (Offline)
          </p>
          <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--status-success-text)]">
            ₹{paidTotal}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {paidFines.length} settled fine{paidFines.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Waived
          </p>
          <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            ₹{waivedTotal}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {waivedFines.length} waived by Super Admin
          </p>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-bg)] p-3.5 text-sm font-medium text-[var(--status-danger-text)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--status-success-text)]/20 bg-[var(--status-success-bg)] p-3.5 text-sm font-medium text-[var(--status-success-text)]"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "UNPAID", label: `Unpaid (${unpaidFines.length})` },
              { key: "PAID", label: `Paid (${paidFines.length})` },
              { key: "WAIVED", label: `Waived (${waivedFines.length})` },
              { key: "ALL", label: `All (${fines.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={
                filter === tab.key
                  ? "cursor-pointer rounded-lg bg-[var(--text-primary)] px-3.5 py-2 text-xs font-semibold text-white"
                  : "cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-blush)]"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search member, ID, book, copy..."
            aria-label="Search fines"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-white py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>

      {/* Fines Table */}
      {filteredFines.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-8 text-center">
          <IndianRupee
            className="mx-auto h-8 w-8 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <p className="mt-3 font-medium text-[var(--text-primary)]">
            No fines match this view
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Switch tabs or clear your search filter to see other records.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
          <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
            <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Book &amp; Fine</th>
                <th className="px-4 py-3">Issued</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status / Settlement</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredFines.map((fine) => {
                const isPaying = payingFineId === fine.id;
                const isWaiving = waivingFineId === fine.id;

                return (
                  <tr key={fine.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {fine.memberName ?? fine.memberEmail ?? "Member"}
                      </p>
                      <p className="text-xs tabular-nums text-[var(--text-muted)]">
                        {fine.membershipNumber ?? "No ID"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {fine.bookTitle}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {FINE_TYPE_LABELS[fine.type]} • Copy{" "}
                        <span className="tabular-nums">{fine.copyCode}</span>
                        {fine.overdueDays ? (
                          <span className="tabular-nums">
                            {" "}
                            ({fine.overdueDays}d)
                          </span>
                        ) : null}
                      </p>
                      {fine.reason ? (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {fine.reason}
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
                      {fine.payment ? (
                        <div className="mt-1.5 space-y-0.5 text-xs text-[var(--text-secondary)]">
                          <p>
                            {PAYMENT_METHOD_LABELS[fine.payment.paymentMethod]}{" "}
                            • {formatDate(fine.payment.paidAt)}
                          </p>
                          {fine.payment.reference ? (
                            <p>Ref: {fine.payment.reference}</p>
                          ) : null}
                          {fine.payment.receivedByName ? (
                            <p>By {fine.payment.receivedByName}</p>
                          ) : null}
                        </div>
                      ) : null}
                      {fine.status === "WAIVED" ? (
                        <div className="mt-1.5 space-y-0.5 text-xs text-[var(--text-secondary)]">
                          <p>{fine.waiveReason}</p>
                          <p>
                            By {fine.waivedByName ?? "Super Admin"} •{" "}
                            {formatDate(fine.waivedAt)}
                          </p>
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {fine.status === "UNPAID" && !isPaying && !isWaiving ? (
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              resetForms();
                              setPayingFineId(fine.id);
                            }}
                            className="cursor-pointer rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-50"
                          >
                            Record Payment
                          </button>
                          {isSuperAdmin ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => {
                                resetForms();
                                setWaivingFineId(fine.id);
                              }}
                              className="cursor-pointer rounded-lg border border-[var(--border-navy)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)] disabled:opacity-50"
                            >
                              Waive Fine
                            </button>
                          ) : null}
                        </div>
                      ) : null}

                      {isPaying ? (
                        <div className="ml-auto w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-3 text-left">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">
                            Confirm Full Payment (
                            <span className="tabular-nums">₹{fine.amount}</span>
                            )
                          </p>
                          <div className="mt-2 space-y-2">
                            <label className="block text-xs font-medium text-[var(--text-secondary)]">
                              Payment Method
                              <select
                                value={paymentMethod}
                                onChange={(e) =>
                                  setPaymentMethod(
                                    e.target.value as PaymentMethod
                                  )
                                }
                                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                              >
                                <option value="CASH">Cash</option>
                                <option value="UPI_OFFLINE">
                                  UPI (Offline)
                                </option>
                                <option value="OTHER">Other</option>
                              </select>
                            </label>
                            <label className="block text-xs font-medium text-[var(--text-secondary)]">
                              Reference (optional)
                              <input
                                type="text"
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
                                maxLength={100}
                                placeholder="Receipt or UPI ref"
                                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                              />
                            </label>
                            <label className="block text-xs font-medium text-[var(--text-secondary)]">
                              Notes (optional)
                              <input
                                type="text"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                maxLength={300}
                                placeholder="Desk note"
                                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                              />
                            </label>
                          </div>
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={resetForms}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleRecordPayment(fine.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-terracotta)] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-50"
                            >
                              <Check
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Confirm ₹{fine.amount}
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {isWaiving && isSuperAdmin ? (
                        <div className="ml-auto w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-3 text-left">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                            <ShieldAlert
                              className="h-3.5 w-3.5 text-[var(--accent-terracotta)]"
                              aria-hidden="true"
                            />
                            Waive Fine (
                            <span className="tabular-nums">₹{fine.amount}</span>
                            )
                          </p>
                          <label className="mt-2 block text-xs font-medium text-[var(--text-secondary)]">
                            Waive Reason (required)
                            <textarea
                              value={waiveReason}
                              onChange={(e) => setWaiveReason(e.target.value)}
                              rows={2}
                              maxLength={300}
                              placeholder="Reason for waiving this fine..."
                              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                            />
                          </label>
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={resetForms}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleWaiveFine(fine.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#B91C1C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-50"
                            >
                              <Check
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Confirm Waiver
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
