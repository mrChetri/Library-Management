"use client";

import { useState, useTransition } from "react";
import { Ban, RotateCcw } from "lucide-react";
import type { MembershipStatus } from "@prisma/client";
import {
  reactivateMemberAction,
  suspendMemberAction,
} from "../actions/staffMemberActions";
import { InlineReasonPrompt } from "./InlineReasonPrompt";

export interface ManagedMemberRow {
  id: string;
  fullName: string | null;
  phoneNumber: string | null;
  membershipNumber: string | null;
  membershipStatus: MembershipStatus;
  suspendedReason: string | null;
}

interface MembersDirectoryTableProps {
  members: ManagedMemberRow[];
}

export function MembersDirectoryTable({ members }: MembersDirectoryTableProps) {
  const [suspendingId, setSuspendingId] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSuspendSubmit(memberId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await suspendMemberAction({
        memberId,
        reason: suspendReason,
      });
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      setSuspendingId(null);
      setSuspendReason("");
    });
  }

  function handleReactivate(memberId: string) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await reactivateMemberAction({ memberId });
      if (!result.ok) {
        setErrorMessage(result.error);
      }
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
                <th className="px-4 py-3">Membership #</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {members.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No approved or suspended members yet.
                  </td>
                </tr>
              ) : (
                members.map((member) => (
                  <tr key={member.id}>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                      {member.membershipNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--text-primary)]">
                        {member.fullName ?? "—"}
                      </p>
                      {member.suspendedReason && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          Suspended: {member.suspendedReason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {member.phoneNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={
                          member.membershipStatus === "APPROVED"
                            ? "inline-flex rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-success-text)]"
                            : "inline-flex rounded-full bg-[var(--status-neutral-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-neutral-text)]"
                        }
                      >
                        {member.membershipStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {member.membershipStatus === "APPROVED" ? (
                        suspendingId === member.id ? (
                          <InlineReasonPrompt
                            inputId={`suspend-reason-${member.id}`}
                            label={`Suspension reason for ${member.fullName ?? "member"}`}
                            placeholder="Suspension reason..."
                            value={suspendReason}
                            confirmLabel="Confirm Suspend"
                            isPending={isPending}
                            onChange={setSuspendReason}
                            onConfirm={() => handleSuspendSubmit(member.id)}
                            onCancel={() => {
                              setSuspendingId(null);
                              setSuspendReason("");
                            }}
                          />
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setSuspendingId(member.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--status-danger-text)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Suspend</span>
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleReactivate(member.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)] disabled:opacity-60"
                        >
                          <RotateCcw
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Reactivate</span>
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
    </div>
  );
}
