import { prisma } from "@/shared/db/prisma";
import { dispatchNotification } from "@/shared/notifications/notify";

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

export interface DailyMaintenanceSummary {
  expiredHoldsCount: number;
  overdueLoansCount: number;
  dueRemindersSentCount: number;
}

/**
 * Runs daily idempotent library maintenance:
 * 1. Expires APPROVED borrow requests past holdExpiresAt and releases their held BookCopy.
 * 2. Transitions ACTIVE loans past dueAt to OVERDUE.
 * 3. Sends 2-day due-date reminders for ACTIVE loans due within the next 2 days.
 *
 * All notifications use deterministic idempotencyKeys so re-runs produce zero duplicates.
 */
export async function runDailyMaintenance(
  now: Date = new Date()
): Promise<DailyMaintenanceSummary> {
  const twoDaysFromNow = new Date(now.getTime() + TWO_DAYS_MS);

  // 1. Expire APPROVED BorrowRequests where holdExpiresAt < now
  const expiredRequests = await prisma.borrowRequest.findMany({
    where: {
      status: "APPROVED",
      holdExpiresAt: { lt: now },
    },
    include: {
      book: {
        select: { title: true },
      },
    },
  });

  let expiredHoldsCount = 0;
  for (const request of expiredRequests) {
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.borrowRequest.updateMany({
        where: {
          id: request.id,
          status: "APPROVED",
        },
        data: { status: "EXPIRED" },
      });

      if (result.count > 0 && request.allocatedCopyId) {
        await tx.bookCopy.updateMany({
          where: {
            id: request.allocatedCopyId,
            status: "HELD",
          },
          data: { status: "AVAILABLE" },
        });
      }

      return result.count;
    });

    if (updated > 0) {
      expiredHoldsCount += 1;
    }

    await dispatchNotification({
      userId: request.memberId,
      type: "HOLD_EXPIRED",
      title: "Book Hold Expired",
      message: `Your hold for "${request.book.title}" has expired because it was not collected within the hold window.`,
      idempotencyKey: `hold-expired:${request.id}`,
    });
  }

  // 2. Transition ACTIVE Loans where dueAt < now to OVERDUE
  const overdueLoans = await prisma.loan.findMany({
    where: {
      status: "ACTIVE",
      dueAt: { lt: now },
    },
    include: {
      bookCopy: {
        include: {
          book: {
            select: { title: true },
          },
        },
      },
    },
  });

  let overdueLoansCount = 0;
  for (const loan of overdueLoans) {
    const result = await prisma.loan.updateMany({
      where: {
        id: loan.id,
        status: "ACTIVE",
      },
      data: { status: "OVERDUE" },
    });

    if (result.count > 0) {
      overdueLoansCount += 1;
    }

    await dispatchNotification({
      userId: loan.memberId,
      type: "LOAN_OVERDUE",
      title: "Book Loan Overdue",
      message: `Your loan for "${loan.bookCopy.book.title}" is now overdue. Please return the book as soon as possible to avoid additional daily fines.`,
      idempotencyKey: `loan-overdue:${loan.id}`,
    });
  }

  // 3. Send 2-day due-date reminders for ACTIVE Loans due within [now, now + 2 days]
  const dueSoonLoans = await prisma.loan.findMany({
    where: {
      status: "ACTIVE",
      dueAt: {
        gte: now,
        lte: twoDaysFromNow,
      },
    },
    include: {
      bookCopy: {
        include: {
          book: {
            select: { title: true },
          },
        },
      },
    },
  });

  let dueRemindersSentCount = 0;
  for (const loan of dueSoonLoans) {
    const dueDateLabel = loan.dueAt.toLocaleDateString("en-IN", {
      dateStyle: "medium",
    });

    const notification = await dispatchNotification({
      userId: loan.memberId,
      type: "LOAN_DUE_REMINDER",
      title: "Book Due Soon",
      message: `Reminder: "${loan.bookCopy.book.title}" is due on ${dueDateLabel}. Please return it on time.`,
      idempotencyKey: `loan-due-reminder:${loan.id}`,
    });

    if (notification) {
      dueRemindersSentCount += 1;
    }
  }

  return {
    expiredHoldsCount,
    overdueLoansCount,
    dueRemindersSentCount,
  };
}
