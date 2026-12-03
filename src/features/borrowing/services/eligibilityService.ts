import type { MembershipStatus, Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import type { BorrowEligibilityResult } from "@/shared/types/borrowing";

export type { BorrowEligibilityResult };

export const MAX_ACTIVE_LOANS_AND_HOLDS = 3;
export const MAX_OPEN_BORROW_REQUESTS = 5;

export type EligibilityDb = Pick<
  Prisma.TransactionClient,
  "userProfile" | "loan" | "fine" | "borrowRequest"
>;

export interface BorrowEligibilitySnapshot {
  membershipStatus: MembershipStatus;
  archivedAt: Date | null;
  overdueLoansCount: number;
  unpaidFinesCount: number;
  activeLoansCount: number;
  approvedHoldsCount: number;
  pendingRequestsCount: number;
  duplicateOpenRequestCount: number;
  duplicateActiveLoanCount: number;
}

export interface MemberBorrowingSummary extends BorrowEligibilityResult {
  activeLoansCount: number;
  approvedHoldsCount: number;
  pendingRequestsCount: number;
  overdueLoansCount: number;
  unpaidFinesCount: number;
}

function getMembershipStatusReason(status: MembershipStatus): string | null {
  switch (status) {
    case "APPROVED":
      return null;
    case "SUSPENDED":
      return "Your membership is currently suspended.";
    case "PENDING":
      return "Your membership application is pending approval.";
    case "REJECTED":
      return "Your membership application was rejected.";
    case "NONE":
    default:
      return "An approved library membership is required to borrow books.";
  }
}

/**
 * Pure rule evaluator for borrow eligibility given pre-fetched counts.
 */
export function evaluateBorrowEligibilityRules(
  snapshot: BorrowEligibilitySnapshot
): BorrowEligibilityResult {
  if (snapshot.archivedAt) {
    return {
      eligible: false,
      reasons: ["Your library account has been archived."],
    };
  }

  const reasons: string[] = [];

  const membershipReason = getMembershipStatusReason(snapshot.membershipStatus);
  if (membershipReason) {
    reasons.push(membershipReason);
  }

  if (snapshot.overdueLoansCount > 0) {
    reasons.push(
      "You have overdue loans that must be returned before borrowing."
    );
  }

  if (snapshot.unpaidFinesCount > 0) {
    reasons.push("You have unpaid fines that must be settled before borrowing.");
  }

  if (
    snapshot.activeLoansCount + snapshot.approvedHoldsCount >=
    MAX_ACTIVE_LOANS_AND_HOLDS
  ) {
    reasons.push(
      `You have reached the maximum limit of ${MAX_ACTIVE_LOANS_AND_HOLDS} active loans and approved holds.`
    );
  }

  if (
    snapshot.pendingRequestsCount + snapshot.approvedHoldsCount >=
    MAX_OPEN_BORROW_REQUESTS
  ) {
    reasons.push(
      `You have reached the maximum limit of ${MAX_OPEN_BORROW_REQUESTS} open borrow requests.`
    );
  }

  if (snapshot.duplicateOpenRequestCount > 0) {
    reasons.push("You already have an open borrow request for this book.");
  }

  if (snapshot.duplicateActiveLoanCount > 0) {
    reasons.push("You already have an active loan for this book.");
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Evaluates whether a member is eligible to submit a borrow request for a book.
 */
export async function evaluateBorrowEligibility(
  memberId: string,
  bookId: string,
  db: EligibilityDb = prisma,
  now: Date = new Date()
): Promise<BorrowEligibilityResult> {
  const profile = await db.userProfile.findUnique({
    where: { id: memberId },
    select: {
      id: true,
      membershipStatus: true,
      archivedAt: true,
    },
  });

  if (!profile) {
    return {
      eligible: false,
      reasons: ["Member profile not found."],
    };
  }

  const [
    overdueLoansCount,
    unpaidFinesCount,
    activeLoansCount,
    approvedHoldsCount,
    pendingRequestsCount,
    duplicateOpenRequestCount,
    duplicateActiveLoanCount,
  ] = await Promise.all([
    db.loan.count({
      where: {
        memberId,
        OR: [{ status: "OVERDUE" }, { status: "ACTIVE", dueAt: { lt: now } }],
      },
    }),
    db.fine.count({
      where: {
        memberId,
        status: "UNPAID",
      },
    }),
    db.loan.count({
      where: {
        memberId,
        status: { in: ["ACTIVE", "OVERDUE"] },
      },
    }),
    db.borrowRequest.count({
      where: {
        memberId,
        status: "APPROVED",
      },
    }),
    db.borrowRequest.count({
      where: {
        memberId,
        status: "PENDING",
      },
    }),
    db.borrowRequest.count({
      where: {
        memberId,
        bookId,
        status: { in: ["PENDING", "APPROVED"] },
      },
    }),
    db.loan.count({
      where: {
        memberId,
        status: { in: ["ACTIVE", "OVERDUE"] },
        bookCopy: { bookId },
      },
    }),
  ]);

  return evaluateBorrowEligibilityRules({
    membershipStatus: profile.membershipStatus,
    archivedAt: profile.archivedAt,
    overdueLoansCount,
    unpaidFinesCount,
    activeLoansCount,
    approvedHoldsCount,
    pendingRequestsCount,
    duplicateOpenRequestCount,
    duplicateActiveLoanCount,
  });
}

/**
 * Summarizes a member's overall borrowing standing and limits for the Member Portal.
 */
export async function getMemberBorrowingSummary(
  memberId: string,
  db: EligibilityDb = prisma,
  now: Date = new Date()
): Promise<MemberBorrowingSummary> {
  const profile = await db.userProfile.findUnique({
    where: { id: memberId },
    select: {
      id: true,
      membershipStatus: true,
      archivedAt: true,
    },
  });

  if (!profile) {
    return {
      eligible: false,
      reasons: ["Member profile not found."],
      activeLoansCount: 0,
      approvedHoldsCount: 0,
      pendingRequestsCount: 0,
      overdueLoansCount: 0,
      unpaidFinesCount: 0,
    };
  }

  const [
    overdueLoansCount,
    unpaidFinesCount,
    activeLoansCount,
    approvedHoldsCount,
    pendingRequestsCount,
  ] = await Promise.all([
    db.loan.count({
      where: {
        memberId,
        OR: [{ status: "OVERDUE" }, { status: "ACTIVE", dueAt: { lt: now } }],
      },
    }),
    db.fine.count({
      where: {
        memberId,
        status: "UNPAID",
      },
    }),
    db.loan.count({
      where: {
        memberId,
        status: { in: ["ACTIVE", "OVERDUE"] },
      },
    }),
    db.borrowRequest.count({
      where: {
        memberId,
        status: "APPROVED",
      },
    }),
    db.borrowRequest.count({
      where: {
        memberId,
        status: "PENDING",
      },
    }),
  ]);

  const result = evaluateBorrowEligibilityRules({
    membershipStatus: profile.membershipStatus,
    archivedAt: profile.archivedAt,
    overdueLoansCount,
    unpaidFinesCount,
    activeLoansCount,
    approvedHoldsCount,
    pendingRequestsCount,
    duplicateOpenRequestCount: 0,
    duplicateActiveLoanCount: 0,
  });

  return {
    ...result,
    activeLoansCount,
    approvedHoldsCount,
    pendingRequestsCount,
    overdueLoansCount,
    unpaidFinesCount,
  };
}
