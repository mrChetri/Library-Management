import type { FineStatus } from "@prisma/client";
import { cn } from "@/shared/utils/cn";

const STATUS_STYLES: Record<FineStatus, { label: string; className: string }> = {
  UNPAID: {
    label: "Unpaid",
    className:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]",
  },
  PAID: {
    label: "Paid",
    className:
      "bg-[var(--status-success-bg)] text-[var(--status-success-text)]",
  },
  WAIVED: {
    label: "Waived",
    className:
      "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]",
  },
};

export function FineStatusBadge({ status }: { status: FineStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        style.className
      )}
    >
      {style.label}
    </span>
  );
}
