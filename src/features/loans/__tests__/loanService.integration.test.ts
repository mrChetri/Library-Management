import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/shared/db/prisma";
import {
  approveBorrowRequest,
  submitBorrowRequest,
} from "@/features/borrowing/services/borrowingService";
import {
  confirmPhysicalHandover,
  confirmPhysicalReturn,
} from "../services/loanService";
import {
  createTestBookWithCopy,
  createTestLibrarySettings,
  createTestMember,
  createTestStaffUser,
  resetTestDatabase,
} from "@/test/dbHelpers";

describe("loanService (real Postgres integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("issues a loan on physical handover and returns it normally", async () => {
    await createTestLibrarySettings();
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const { book, copy } = await createTestBookWithCopy({ copyCode: "LON-001" });

    // 1. Request & approve so the copy is HELD and ready for pickup
    const request = await submitBorrowRequest(member.id, book.id);
    await approveBorrowRequest(request.id, staff.id);

    // 2. Handover creates an ACTIVE Loan and marks the copy ON_LOAN
    const issuedAt = new Date("2026-01-01T10:00:00Z");
    const loan = await confirmPhysicalHandover(request.id, staff.id, issuedAt);

    expect(loan.status).toBe("ACTIVE");
    expect(loan.bookCopyId).toBe(copy.id);

    const copyAfterHandover = await prisma.bookCopy.findUnique({
      where: { id: copy.id },
    });
    expect(copyAfterHandover?.status).toBe("ON_LOAN");

    // 3. Normal return 3 days later -> Loan becomes RETURNED, copy becomes AVAILABLE
    const returnedAt = new Date("2026-01-04T10:00:00Z");
    const returnResult = await confirmPhysicalReturn(
      { loanId: loan.id, condition: "NORMAL" },
      staff.id,
      returnedAt,
    );

    expect(returnResult.loan.status).toBe("RETURNED");
    expect(returnResult.overdueAmount).toBe(0);
    expect(returnResult.manualFineAmount).toBe(0);

    const copyAfterReturn = await prisma.bookCopy.findUnique({
      where: { id: copy.id },
    });
    expect(copyAfterReturn?.status).toBe("AVAILABLE");
  });

  it("creates an overdue fine and a damage fine when returned late and damaged", async () => {
    await createTestLibrarySettings(); // dailyFineRate = 10
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const { book, copy } = await createTestBookWithCopy({ copyCode: "LON-002" });

    const request = await submitBorrowRequest(member.id, book.id);
    await approveBorrowRequest(request.id, staff.id);

    // Standard loan is 14 days; issued Jan 1 -> due Jan 15
    const issuedAt = new Date("2026-01-01T10:00:00Z");
    const loan = await confirmPhysicalHandover(request.id, staff.id, issuedAt);

    // Return 20 days later (Jan 21) -> 6 days overdue + DAMAGED with 50 rupee manual fine
    const lateReturnAt = new Date("2026-01-21T10:00:00Z");
    const returnResult = await confirmPhysicalReturn(
      {
        loanId: loan.id,
        condition: "DAMAGED",
        manualFineAmount: 50,
        manualFineReason: "Torn cover",
      },
      staff.id,
      lateReturnAt,
    );

    expect(returnResult.loan.status).toBe("RETURNED_DAMAGED");
    expect(returnResult.overdueDays).toBe(6);
    expect(returnResult.overdueAmount).toBe(60); // 6 days * 10/day
    expect(returnResult.manualFineAmount).toBe(50);

    // Damaged copy should go to MAINTENANCE so it can't be borrowed until repaired
    const copyInDb = await prisma.bookCopy.findUnique({ where: { id: copy.id } });
    expect(copyInDb?.status).toBe("MAINTENANCE");

    // Verify both Fine rows really exist in Postgres
    const finesInDb = await prisma.fine.findMany({
      where: { loanId: loan.id },
      orderBy: { type: "asc" },
    });
    expect(finesInDb.map((f) => f.type)).toEqual(["OVERDUE", "DAMAGE"]);
  });
});
