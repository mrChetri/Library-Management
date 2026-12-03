const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_LOAN_DAYS = 14;

/**
 * Calculates the due timestamp 14 calendar days from `issuedAt` at 23:59:59.999 UTC.
 */
export function calculateDueAt(issuedAt: Date): Date {
  const due = new Date(issuedAt.getTime());
  due.setUTCDate(due.getUTCDate() + DEFAULT_LOAN_DAYS);
  due.setUTCHours(23, 59, 59, 999);
  return due;
}

/**
 * Calculates full calendar days past `dueAt` (UTC calendar days), returning 0
 * if `returnedAt` is on or before `dueAt`.
 */
export function calculateOverdueDays(dueAt: Date, returnedAt: Date): number {
  if (returnedAt.getTime() <= dueAt.getTime()) {
    return 0;
  }

  const dueUtcDay = Date.UTC(
    dueAt.getUTCFullYear(),
    dueAt.getUTCMonth(),
    dueAt.getUTCDate()
  );
  const returnedUtcDay = Date.UTC(
    returnedAt.getUTCFullYear(),
    returnedAt.getUTCMonth(),
    returnedAt.getUTCDate()
  );

  const diffDays = Math.floor((returnedUtcDay - dueUtcDay) / MS_PER_DAY);
  return Math.max(0, diffDays);
}

/**
 * Calculates the overdue fine amount in whole integer rupees.
 */
export function calculateOverdueFineAmount(
  overdueDays: number,
  dailyFineRate: number
): number {
  if (overdueDays <= 0 || dailyFineRate <= 0) {
    return 0;
  }
  return Math.trunc(overdueDays) * Math.trunc(dailyFineRate);
}
