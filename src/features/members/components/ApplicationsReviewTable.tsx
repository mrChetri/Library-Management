"use client";

import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import {
  approveMembershipApplicationAction,
  rejectMembershipApplicationAction,
} from "../actions/staffMemberActions";
import { InlineReasonPrompt } from "./InlineReasonPrompt";

export interface PendingApplicationRow {
  id: string;
  fullName: string | null;
  phoneNumber: string | null;
  address: string | null;
  updatedAt: string;
}

interface ApplicationsReviewTableProps {
  applications: PendingApplicationRow[];
}

export function ApplicationsReviewTable({
  applications,
}: ApplicationsReviewTableProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleApprove(memberId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await approveMembershipApplicationAction({ memberId });
      if (!result.ok) {
        setErrorMessage(result.error);
      }
    });
  }

  function handleRejectSubmit(memberId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await rejectMembershipApplicationAction({
        memberId,
        reason: rejectReason,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      setRejectingId(null);
      setRejectReason("");
    });
  }

  return (
    <div className="space-y-4">
      {errorMessage && (
        <p className="rounded-lg bg-[var(--status-danger-bg)] p-3 text-sm font-medium text-[var(--status-danger-text)]">
          {errorMessage}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {applications.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No pending membership applications.
                  </td>
                </tr>
              ) : (
                applications.map((applicant) => (
                  <tr key={applicant.id}>
                    <td className="px-4 py-3.5 font-medium text-[var(--text-primary)]">
                      {applicant.fullName ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {applicant.phoneNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                      {applicant.address ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {rejectingId === applicant.id ? (
                        <InlineReasonPrompt
                          inputId={`reject-reason-${applicant.id}`}
                          label={`Rejection reason for ${applicant.fullName ?? "applicant"}`}
                          placeholder="Rejection reason..."
                          value={rejectReason}
                          confirmLabel="Confirm Reject"
                          isPending={isPending}
                          onChange={setRejectReason}
                          onConfirm={() => handleRejectSubmit(applicant.id)}
                          onCancel={() => {
                            setRejectingId(null);
                            setRejectReason("");
                          }}
                        />
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleApprove(applicant.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--accent-terracotta)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-terracotta-hover)] disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setRejectingId(applicant.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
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
