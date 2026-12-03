import type { LoanStatus } from "@prisma/client";

const LOAN_STATUS_STYLES: Record<
  LoanStatus,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: "Active",
    className:
      "bg-[var(--bg-blush)] text-[var(--text-primary)] border border-[var(--bg-blush-strong)]",
  },
  OVERDUE: {
    label: "Overdue",
    className:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
  RETURNED: {
    label: "Returned",
    className:
      "bg-[var(--status-success-bg)] text-[var(--status-success-text)]",
  },
  RETURNED_DAMAGED: {
    label: "Returned Damaged",
    className:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
  LOST: {
    label: "Lost",
    className:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
};

export function LoanStatusBadge({
  status,
  isPastDue = false,
}: {
  status: LoanStatus;
  isPastDue?: boolean;
}) {
  const effectiveStatus: LoanStatus =
    status === "ACTIVE" && isPastDue ? "OVERDUE" : status;
  const config = LOAN_STATUS_STYLES[effectiveStatus];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
