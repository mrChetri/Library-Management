import type { UserProfile } from "@prisma/client";
import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";
import { dispatchNotification } from "@/shared/notifications/notify";
import {
  evaluateBorrowEligibility,
  getMemberBorrowingSummary,
} from "./eligibilityService";

const DEFAULT_HOLD_EXPIRY_DAYS = 2;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Submits a new PENDING borrow request after verifying member eligibility
 * and book copy availability.
 */
export async function submitBorrowRequest(memberId: string, bookId: string) {
  const eligibility = await evaluateBorrowEligibility(memberId, bookId, prisma);
  if (!eligibility.eligible) {
    throw new Error(
      eligibility.reasons[0] ?? "You are not eligible to borrow this book."
    );
  }

  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { id: true, archivedAt: true },
  });

  if (!book || book.archivedAt) {
    throw new Error("This book is not available in the catalogue.");
  }

  const availableCopiesCount = await prisma.bookCopy.count({
    where: {
      bookId,
      status: "AVAILABLE",
    },
  });

  if (availableCopiesCount < 1) {
    throw new Error("No available copies remain for this book.");
  }

  return prisma.borrowRequest.create({
    data: {
      memberId,
      bookId,
      status: "PENDING",
    },
  });
}

/**
 * Approves a PENDING borrow request inside a transaction, locking an AVAILABLE
 * BookCopy with FOR UPDATE, transitioning it to HELD, setting hold expiry from
 * LibrarySetting, and recording an AuditLog entry.
 */
export async function approveBorrowRequest(
  requestId: string,
  staffId: string
) {
  const updatedRequest = await prisma.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error("Borrow request not found.");
    }

    if (request.status !== "PENDING") {
      throw new Error("Only pending borrow requests can be approved.");
    }

    const summary = await getMemberBorrowingSummary(request.memberId, tx);
    if (!summary.eligible) {
      throw new Error(
        summary.reasons[0] ?? "Member is no longer eligible to borrow."
      );
    }

    const lockedCopies = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM "BookCopy"
      WHERE "bookId" = ${request.bookId}
        AND status = 'AVAILABLE'
      ORDER BY "copyCode" ASC
      LIMIT 1
      FOR UPDATE
    `;

    const allocatedCopyId = lockedCopies[0]?.id;
    if (!allocatedCopyId) {
      throw new Error("No available copies remain for this book.");
    }

    const setting = await tx.librarySetting.findUnique({
      where: { id: "default" },
      select: { holdExpiryDays: true },
    });
    const holdExpiryDays =
      setting?.holdExpiryDays ?? DEFAULT_HOLD_EXPIRY_DAYS;

    const approvedAt = new Date();
    const holdExpiresAt = new Date(
      approvedAt.getTime() + holdExpiryDays * MS_PER_DAY
    );

    await tx.bookCopy.update({
      where: { id: allocatedCopyId },
      data: { status: "HELD" },
    });

    const updated = await tx.borrowRequest.update({
      where: { id: requestId },
      data: {
        status: "APPROVED",
        allocatedCopyId,
        approvedAt,
        holdExpiresAt,
        reviewedById: staffId,
      },
    });

    await recordAuditLog(
      {
        actorId: staffId,
        action: "BORROW_REQUEST_APPROVED",
        entityType: "BorrowRequest",
        entityId: requestId,
        metadata: {
          memberId: request.memberId,
          bookId: request.bookId,
          allocatedCopyId,
          holdExpiresAt: holdExpiresAt.toISOString(),
        },
      },
      tx
    );

    return updated;
  }, { timeout: 15_000 });

  try {
    const expiryLabel = updatedRequest.holdExpiresAt
      ? updatedRequest.holdExpiresAt.toLocaleDateString("en-IN", {
          dateStyle: "medium",
        })
      : "the hold expires";
    await dispatchNotification({
      userId: updatedRequest.memberId,
      type: "BORROW_REQUEST_APPROVED",
      title: "Borrow Request Approved",
      message: `Your borrow request has been approved. Please collect your reserved copy before ${expiryLabel}.`,
    });
  } catch {
    // Best-effort notification
  }

  return updatedRequest;
}

/**
 * Rejects a PENDING borrow request with a required reason and records an AuditLog.
 */
export async function rejectBorrowRequest(
  requestId: string,
  staffId: string,
  reason: string
) {
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new Error("Rejection reason is required.");
  }

  const updatedRequest = await prisma.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error("Borrow request not found.");
    }

    if (request.status !== "PENDING") {
      throw new Error("Only pending borrow requests can be rejected.");
    }

    const updated = await tx.borrowRequest.update({
      where: { id: requestId },
      data: {
        status: "REJECTED",
        reviewedById: staffId,
        decisionReason: trimmedReason,
      },
    });

    await recordAuditLog(
      {
        actorId: staffId,
        action: "BORROW_REQUEST_REJECTED",
        entityType: "BorrowRequest",
        entityId: requestId,
        metadata: {
          memberId: request.memberId,
          bookId: request.bookId,
          reason: trimmedReason,
        },
      },
      tx
    );

    return updated;
  }, { timeout: 15_000 });

  try {
    await dispatchNotification({
      userId: updatedRequest.memberId,
      type: "BORROW_REQUEST_REJECTED",
      title: "Borrow Request Rejected",
      message: `Your borrow request was rejected. Reason: ${trimmedReason}`,
    });
  } catch {
    // Best-effort notification
  }

  return updatedRequest;
}

/**
 * Cancels a borrow request. Members may cancel their own PENDING or APPROVED
 * requests; staff may cancel APPROVED holds. Cancelling an APPROVED hold
 * atomically releases the allocated BookCopy back to AVAILABLE.
 */
export async function cancelBorrowRequest(
  requestId: string,
  actorProfile: Pick<UserProfile, "id" | "role">
) {
  const isStaff =
    actorProfile.role === "LIBRARIAN" || actorProfile.role === "SUPER_ADMIN";

  return prisma.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error("Borrow request not found.");
    }

    if (isStaff) {
      const isOwnPending =
        request.memberId === actorProfile.id && request.status === "PENDING";
      if (request.status !== "APPROVED" && !isOwnPending) {
        throw new Error(
          "Staff can only cancel approved holds; reject pending requests instead."
        );
      }
    } else {
      if (request.memberId !== actorProfile.id) {
        throw new Error("You can only cancel your own borrow requests.");
      }
      if (request.status !== "PENDING" && request.status !== "APPROVED") {
        throw new Error(
          "Only pending or approved borrow requests can be cancelled."
        );
      }
    }

    if (request.status === "APPROVED" && request.allocatedCopyId) {
      await tx.bookCopy.update({
        where: { id: request.allocatedCopyId },
        data: { status: "AVAILABLE" },
      });
    }

    const updatedRequest = await tx.borrowRequest.update({
      where: { id: requestId },
      data: {
        status: "CANCELLED",
      },
    });

    if (isStaff && request.status === "APPROVED") {
      await recordAuditLog(
        {
          actorId: actorProfile.id,
          action: "BORROW_HOLD_CANCELLED",
          entityType: "BorrowRequest",
          entityId: requestId,
          metadata: {
            memberId: request.memberId,
            bookId: request.bookId,
            releasedCopyId: request.allocatedCopyId,
          },
        },
        tx
      );
    }

    return updatedRequest;
  });
}

export async function listMemberBorrowRequests(memberId: string) {
  return prisma.borrowRequest.findMany({
    where: { memberId },
    orderBy: [{ createdAt: "desc" }],
    include: {
      book: {
        select: {
          id: true,
          title: true,
          author: true,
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

export async function listStaffBorrowRequests() {
  return prisma.borrowRequest.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: {
      member: {
        select: {
          id: true,
          fullName: true,
          membershipNumber: true,
          membershipStatus: true,
        },
      },
      book: {
        select: {
          id: true,
          title: true,
          author: true,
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
