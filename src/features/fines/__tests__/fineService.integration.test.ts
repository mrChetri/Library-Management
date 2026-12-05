import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/shared/db/prisma";
import { recordFinePayment, waiveFine } from "../services/fineService";
import {
  createTestBookWithCopy,
  createTestMember,
  createTestStaffUser,
  resetTestDatabase,
} from "@/test/dbHelpers";

/**
 * Helper for this file: inserts a returned Loan and an UNPAID Fine row directly
 * so fineService tests run fast without repeating full borrow/handover flows.
 */
async function createUnpaidDamageFine(staffId: string, memberId: string) {
  const { copy } = await createTestBookWithCopy({ copyCode: "FIN-001" });

  const loan = await prisma.loan.create({
    data: {
      memberId,
      bookCopyId: copy.id,
      issuedById: staffId,
      returnedToId: staffId,
      dueAt: new Date("2026-01-15T10:00:00Z"),
      returnedAt: new Date("2026-01-10T10:00:00Z"),
      status: "RETURNED_DAMAGED",
    },
  });

  return prisma.fine.create({
    data: {
      memberId,
      loanId: loan.id,
      type: "DAMAGE",
      amount: 100,
      reason: "Water damage",
      status: "UNPAID",
    },
  });
}

describe("fineService (real Postgres integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("records a fine payment, marks the fine PAID, and blocks double payment", async () => {
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const fine = await createUnpaidDamageFine(staff.id, member.id);

    // 1. Record offline payment
    const paymentResult = await recordFinePayment(
      {
        fineId: fine.id,
        paymentMethod: "CASH",
        reference: "RCPT-01",
      },
      staff.id,
    );

    expect(paymentResult.fine.status).toBe("PAID");
    expect(paymentResult.payment.amount).toBe(100);

    // 2. Trying to pay the same fine again should fail
    await expect(
      recordFinePayment({ fineId: fine.id, paymentMethod: "CASH" }, staff.id),
    ).rejects.toThrow();

    // 3. Verify FinePayment row exists in Postgres
    const savedPayment = await prisma.finePayment.findUnique({
      where: { fineId: fine.id },
    });
    expect(savedPayment?.reference).toBe("RCPT-01");
  });

  it("waives an unpaid fine and saves the waive reason", async () => {
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const fine = await createUnpaidDamageFine(staff.id, member.id);

    const waived = await waiveFine(
      { fineId: fine.id, waiveReason: "First-time accidental damage" },
      staff.id,
    );

    expect(waived.status).toBe("WAIVED");
    expect(waived.waiveReason).toBe("First-time accidental damage");
  });
});
