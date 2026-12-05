import type { BookCopyStatus, FineType, LoanStatus, Prisma } from "@prisma/client";
import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";
import { dispatchNotification } from "@/shared/notifications/notify";
import type { ConfirmReturnInput, ReturnCondition } from "../schemas/loanSchema";
import {
  calculateDueAt,
  calculateOverdueDays,
  calculateOverdueFineAmount,
} from "./loanCalculations";

const MAX_ACTIVE_LOANS_AND_HOLDS = 3;
const DEFAULT_DAILY_FINE_RATE = 10;

type LoanEligibilityTx = Pick<
  Prisma.TransactionClient,
  "loan" | "fine" | "borrowRequest"
>;

const RETURN_TRANSITIONS: Record<
  ReturnCondition,
  { loanStatus: LoanStatus; copyStatus: BookCopyStatus }
> = {
  NORMAL: { loanStatus: "RETURNED", copyStatus: "AVAILABLE" },
  DAMAGED: { loanStatus: "RETURNED_DAMAGED", copyStatus: "MAINTENANCE" },
  LOST: { loanStatus: "LOST", copyStatus: "LOST" },
};

async function assertHandoverEligibility(
  tx: LoanEligibilityTx,
  memberId: string,
  borrowRequestId: string,
  membershipStatus: string,
  archivedAt: Date | null,
  now: Date
): Promise<void> {
  if (archivedAt) {
    throw new Error("Member account has been archived.");
  }
  if (membershipStatus !== "APPROVED") {
    throw new Error("Member must have an approved membership for handover.");
  }

  const [overdueLoansCount, unpaidFinesCount, activeLoansCount, otherApprovedHoldsCount] =
    await Promise.all([
      tx.loan.count({
        where: {
          memberId,
          OR: [
            { status: "OVERDUE" },
            { status: "ACTIVE", dueAt: { lt: now } },
          ],
        },
      }),
      tx.fine.count({
        where: {
          memberId,
          status: "UNPAID",
        },
      }),
      tx.loan.count({
        where: {
          memberId,
          status: { in: ["ACTIVE", "OVERDUE"] },
        },
      }),
      tx.borrowRequest.count({
        where: {
          memberId,
          status: "APPROVED",
          id: { not: borrowRequestId },
        },
      }),
    ]);

  if (overdueLoansCount > 0) {
    throw new Error("Member has overdue loans that must be returned first.");
  }
  if (unpaidFinesCount > 0) {
    throw new Error("Member has unpaid fines that must be settled first.");
  }
  if (activeLoansCount + otherApprovedHoldsCount >= MAX_ACTIVE_LOANS_AND_HOLDS) {
    throw new Error(
      `Member has reached the maximum limit of ${MAX_ACTIVE_LOANS_AND_HOLDS} active loans and approved holds.`
    );
  }
}

/**
 * Confirms physical handover of an APPROVED BorrowRequest's held BookCopy,
 * re-checking member eligibility and atomically transitioning BorrowRequest -> FULFILLED,
 * BookCopy -> ON_LOAN, creating an ACTIVE Loan, and recording an AuditLog.
 */
export async function confirmPhysicalHandover(
  borrowRequestId: string,
  staffId: string,
  now: Date = new Date()
) {
  const loan = await prisma.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({
      where: { id: borrowRequestId },
      include: {
        allocatedCopy: {
          select: { id: true, status: true },
        },
        member: {
          select: {
            id: true,
            membershipStatus: true,
            archivedAt: true,
          },
        },
      },
    });

    if (!request) {
      throw new Error("Borrow request not found.");
    }

    if (request.status !== "APPROVED") {
      throw new Error("Only approved borrow requests can be handed over.");
    }

    if (!request.allocatedCopyId || !request.allocatedCopy) {
      throw new Error("Borrow request does not have an allocated copy.");
    }

    if (request.allocatedCopy.status !== "HELD") {
      throw new Error("Allocated book copy is not currently held for pickup.");
    }

    await assertHandoverEligibility(
      tx,
      request.memberId,
      request.id,
      request.member.membershipStatus,
      request.member.archivedAt,
      now
    );

    const dueAt = calculateDueAt(now);

    await tx.borrowRequest.update({
      where: { id: request.id },
      data: { status: "FULFILLED" },
    });

    await tx.bookCopy.update({
      where: { id: request.allocatedCopyId },
      data: { status: "ON_LOAN" },
    });

    const createdLoan = await tx.loan.create({
      data: {
        memberId: request.memberId,
        bookCopyId: request.allocatedCopyId,
        borrowRequestId: request.id,
        issuedById: staffId,
        issuedAt: now,
        dueAt,
        status: "ACTIVE",
      },
    });

    await recordAuditLog(
      {
        actorId: staffId,
        action: "LOAN_HANDOVER_CONFIRMED",
        entityType: "Loan",
        entityId: createdLoan.id,
        metadata: {
          borrowRequestId: request.id,
          memberId: request.memberId,
          bookCopyId: request.allocatedCopyId,
          dueAt: dueAt.toISOString(),
        },
      },
      tx
    );

    return createdLoan;
  }, { timeout: 15_000 });

  try {
    await dispatchNotification({
      userId: loan.memberId,
      type: "LOAN_ISSUED",
      title: "Book Issued",
      message: `Your book has been handed over. Please return it by ${loan.dueAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}.`,
    });
  } catch {
    // Best-effort notification
  }

  return loan;
}

/**
 * Confirms physical return (or loss) of an ACTIVE/OVERDUE Loan inside a transaction,
 * updating Loan & BookCopy statuses, assessing any overdue Fine and optional manual
 * DAMAGE/LOST Fine, and recording an AuditLog.
 */
export async function confirmPhysicalReturn(
  input: ConfirmReturnInput,
  staffId: string,
  now: Date = new Date()
) {
  const result = await prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({
      where: { id: input.loanId },
    });

    if (!loan) {
      throw new Error("Loan not found.");
    }

    if (loan.status !== "ACTIVE" && loan.status !== "OVERDUE") {
      throw new Error("Only active or overdue loans can be returned.");
    }

    const manualFineAmount = input.manualFineAmount ?? 0;
    const manualFineReason = input.manualFineReason?.trim();
    if (manualFineAmount > 0 && !manualFineReason) {
      throw new Error("A reason is required when assessing a manual fine.");
    }

    const setting = await tx.librarySetting.findUnique({
      where: { id: "default" },
      select: { dailyFineRate: true },
    });
    const dailyFineRate = setting?.dailyFineRate ?? DEFAULT_DAILY_FINE_RATE;

    const { loanStatus, copyStatus } = RETURN_TRANSITIONS[input.condition];

    const updatedLoan = await tx.loan.update({
      where: { id: loan.id },
      data: {
        status: loanStatus,
        returnedAt: now,
        returnedToId: staffId,
      },
    });

    await tx.bookCopy.update({
      where: { id: loan.bookCopyId },
      data: { status: copyStatus },
    });

    const overdueDays = calculateOverdueDays(loan.dueAt, now);
    const overdueAmount = calculateOverdueFineAmount(overdueDays, dailyFineRate);

    if (overdueDays > 0 && overdueAmount > 0) {
      await tx.fine.create({
        data: {
          memberId: loan.memberId,
          loanId: loan.id,
          type: "OVERDUE",
          amount: overdueAmount,
          dailyRateSnapshot: dailyFineRate,
          overdueDays,
          reason: `Overdue return (${overdueDays} day(s) at ₹${dailyFineRate}/day)`,
          status: "UNPAID",
        },
      });
    }

    if (manualFineAmount > 0 && manualFineReason) {
      const manualFineType: FineType =
        input.condition === "LOST" ? "LOST" : "DAMAGE";
      await tx.fine.create({
        data: {
          memberId: loan.memberId,
          loanId: loan.id,
          type: manualFineType,
          amount: manualFineAmount,
          reason: manualFineReason,
          status: "UNPAID",
        },
      });
    }

    await recordAuditLog(
      {
        actorId: staffId,
        action: "LOAN_RETURN_CONFIRMED",
        entityType: "Loan",
        entityId: loan.id,
        metadata: {
          condition: input.condition,
          loanStatus,
          copyStatus,
          overdueDays,
          overdueAmount,
          manualFineAmount,
        },
      },
      tx
    );

    return {
      loan: updatedLoan,
      overdueDays,
      overdueAmount,
      manualFineAmount,
    };
  });

  const fineTotal = result.overdueAmount + result.manualFineAmount;
  const fineNote = fineTotal > 0 ? ` Total fine assessed: ₹${fineTotal}.` : "";
  try {
    await dispatchNotification({
      userId: result.loan.memberId,
      type: "LOAN_RETURNED",
      title: "Book Return Recorded",
      message: `Your loan return has been recorded (${result.loan.status}).${fineNote}`,
    });
  } catch {
    // Best-effort notification
  }

  return result;
}

/**
 * Lists all loans for a specific member, newest first.
 */
export async function listMemberLoans(memberId: string) {
  return prisma.loan.findMany({
    where: { memberId },
    orderBy: { issuedAt: "desc" },
    include: {
      bookCopy: {
        select: {
          id: true,
          copyCode: true,
          book: {
            select: {
              id: true,
              title: true,
              author: true,
              shelfLocation: true,
            },
          },
        },
      },
      fines: {
        select: {
          id: true,
          type: true,
          amount: true,
          status: true,
          reason: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/**
 * Lists all loans for staff operations, newest first.
 */
export async function listLoansForAdmin() {
  return prisma.loan.findMany({
    orderBy: { issuedAt: "desc" },
    include: {
      member: {
        select: {
          id: true,
          fullName: true,
          membershipNumber: true,
          email: true,
        },
      },
      bookCopy: {
        select: {
          id: true,
          copyCode: true,
          book: {
            select: {
              id: true,
              title: true,
              shelfLocation: true,
            },
          },
        },
      },
      fines: {
        select: {
          id: true,
          type: true,
          amount: true,
          status: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/**
 * Lists APPROVED BorrowRequests ready for physical handover at the library desk.
 */
export async function listReadyForHandoverRequests() {
  return prisma.borrowRequest.findMany({
    where: { status: "APPROVED" },
    orderBy: { approvedAt: "asc" },
    include: {
      member: {
        select: {
          id: true,
          fullName: true,
          membershipNumber: true,
        },
      },
      book: {
        select: {
          id: true,
          title: true,
          shelfLocation: true,
        },
      },
      allocatedCopy: {
        select: {
          id: true,
          copyCode: true,
        },
      },
    },
  });
}
