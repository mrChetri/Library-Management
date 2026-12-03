import type { BorrowRequestStatus } from "@prisma/client";

const STATUS_STYLES: Record<
  BorrowRequestStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending Review",
    className:
      "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]",
  },
  APPROVED: {
    label: "Approved Hold",
    className:
      "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]",
  },
  FULFILLED: {
    label: "Fulfilled",
    className:
      "bg-[var(--status-success-bg)] text-[var(--status-success-text)]",
  },
  REJECTED: {
    label: "Rejected",
    className:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
  CANCELLED: {
    label: "Cancelled",
    className:
      "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  },
  EXPIRED: {
    label: "Expired",
    className:
      "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  },
};

export function BorrowStatusBadge({ status }: { status: BorrowRequestStatus }) {
  const config = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
