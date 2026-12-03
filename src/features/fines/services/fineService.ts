import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";
import { dispatchNotification } from "@/shared/notifications/notify";
import type {
  RecordFinePaymentInput,
  WaiveFineInput,
} from "../schemas/fineSchema";

/**
 * Records a full offline payment for an unpaid Fine and marks it PAID
 * atomically with an immutable AuditLog entry.
 */
export async function recordFinePayment(
  input: RecordFinePaymentInput,
  staffId: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({
      where: { id: input.fineId },
      include: { payment: true },
    });

    if (!fine) {
      throw new Error("Fine not found");
    }

    if (fine.status !== "UNPAID") {
      throw new Error("Only unpaid fines can be settled");
    }

    if (fine.payment) {
      throw new Error("A payment has already been recorded for this fine");
    }

    const reference = input.reference?.trim() || null;
    const notes = input.notes?.trim() || null;

    const payment = await tx.finePayment.create({
      data: {
        fineId: fine.id,
        amount: fine.amount,
        receivedById: staffId,
        paymentMethod: input.paymentMethod,
        reference,
        notes,
        paidAt: new Date(),
      },
    });

    const updatedFine = await tx.fine.update({
      where: { id: fine.id },
      data: {
        status: "PAID",
      },
    });

    await recordAuditLog(
      {
        actorId: staffId,
        action: "FINE_PAYMENT_RECORDED",
        entityType: "Fine",
        entityId: fine.id,
        metadata: {
          finePaymentId: payment.id,
          memberId: fine.memberId,
          loanId: fine.loanId,
          amount: fine.amount,
          paymentMethod: input.paymentMethod,
          reference,
        },
      },
      tx
    );

    return { fine: updatedFine, payment };
  });

  try {
    await dispatchNotification({
      userId: result.fine.memberId,
      type: "FINE_PAID",
      title: "Fine Payment Recorded",
      message: `Your offline payment of ₹${result.payment.amount} (${result.payment.paymentMethod}) has been recorded.`,
    });
  } catch {
    // Best-effort notification
  }

  return result;
}

/**
 * Waives an unpaid Fine on behalf of a Super Admin, recording the required
 * reason and an immutable AuditLog entry inside a transaction.
 */
export async function waiveFine(input: WaiveFineInput, superAdminId: string) {
  return prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({
      where: { id: input.fineId },
      include: { payment: true },
    });

    if (!fine) {
      throw new Error("Fine not found");
    }

    if (fine.status !== "UNPAID" || fine.payment) {
      throw new Error("Only unpaid fines can be waived");
    }

    const waiveReason = input.waiveReason.trim();

    const updatedFine = await tx.fine.update({
      where: { id: fine.id },
      data: {
        status: "WAIVED",
        waivedById: superAdminId,
        waiveReason,
        waivedAt: new Date(),
      },
    });

    await recordAuditLog(
      {
        actorId: superAdminId,
        action: "FINE_WAIVED",
        entityType: "Fine",
        entityId: fine.id,
        metadata: {
          memberId: fine.memberId,
          loanId: fine.loanId,
          amount: fine.amount,
          waiveReason,
        },
      },
      tx
    );

    return updatedFine;
  });
}

/**
 * Lists all fines and their associated offline payments for a single member.
 */
export async function listMemberFines(memberId: string) {
  return prisma.fine.findMany({
    where: { memberId },
    include: {
      loan: {
        include: {
          bookCopy: {
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                },
              },
            },
          },
        },
      },
      payment: {
        include: {
          receivedBy: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
      waivedBy: {
        select: {
          id: true,
          fullName: true,
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}

/**
 * Lists all member fines across the library for the staff offline fines console.
 */
export async function listFinesForAdmin() {
  return prisma.fine.findMany({
    include: {
      member: {
        select: {
          id: true,
          fullName: true,
          email: true,
          membershipNumber: true,
        },
      },
      loan: {
        include: {
          bookCopy: {
            include: {
              book: {
                select: {
                  id: true,
                  title: true,
                  author: true,
                },
              },
            },
          },
        },
      },
      payment: {
        include: {
          receivedBy: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
      },
      waivedBy: {
        select: {
          id: true,
          fullName: true,
        },
      },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}
