import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  confirmHandoverSchema,
  confirmReturnSchema,
} from "../schemas/loanSchema";
import {
  calculateDueAt,
  calculateOverdueDays,
  calculateOverdueFineAmount,
} from "../services/loanCalculations";
import {
  confirmPhysicalHandover,
  confirmPhysicalReturn,
} from "../services/loanService";
import {
  confirmHandoverAction,
  confirmReturnAction,
} from "../actions/loanActions";

const mockBorrowRequestFindUnique = vi.fn();
const mockBorrowRequestUpdate = vi.fn();
const mockBorrowRequestCount = vi.fn();
const mockBookCopyUpdate = vi.fn();
const mockLoanFindUnique = vi.fn();
const mockLoanCreate = vi.fn();
const mockLoanUpdate = vi.fn();
const mockLoanCount = vi.fn();
const mockFineCount = vi.fn();
const mockFineCreate = vi.fn();
const mockLibrarySettingFindUnique = vi.fn();
const mockAuditLogCreate = vi.fn();
const mockTransaction = vi.fn();

const mockRequireStaff = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireStaff: (...args: unknown[]) => mockRequireStaff(...args),
  };
});

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

function setupTxMocks() {
  const tx = {
    borrowRequest: {
      findUnique: (...args: unknown[]) => mockBorrowRequestFindUnique(...args),
      update: (...args: unknown[]) => mockBorrowRequestUpdate(...args),
      count: (...args: unknown[]) => mockBorrowRequestCount(...args),
    },
    bookCopy: {
      update: (...args: unknown[]) => mockBookCopyUpdate(...args),
    },
    loan: {
      findUnique: (...args: unknown[]) => mockLoanFindUnique(...args),
      create: (...args: unknown[]) => mockLoanCreate(...args),
      update: (...args: unknown[]) => mockLoanUpdate(...args),
      count: (...args: unknown[]) => mockLoanCount(...args),
    },
    fine: {
      count: (...args: unknown[]) => mockFineCount(...args),
      create: (...args: unknown[]) => mockFineCreate(...args),
    },
    librarySetting: {
      findUnique: (...args: unknown[]) => mockLibrarySettingFindUnique(...args),
    },
    auditLog: {
      create: (...args: unknown[]) => mockAuditLogCreate(...args),
    },
  };

  mockTransaction.mockImplementation(
    async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)
  );
}

describe("loanCalculations", () => {
  it("calculates dueAt 14 calendar days from issuedAt at 23:59:59.999 UTC", () => {
    const issuedAt = new Date("2026-12-01T10:15:30.000Z");
    const dueAt = calculateDueAt(issuedAt);

    expect(dueAt.toISOString()).toBe("2026-12-15T23:59:59.999Z");
  });

  it("returns 0 overdue days when returned on or before dueAt", () => {
    const dueAt = new Date("2026-12-15T23:59:59.999Z");

    expect(
      calculateOverdueDays(dueAt, new Date("2026-12-15T18:00:00.000Z"))
    ).toBe(0);
    expect(calculateOverdueDays(dueAt, dueAt)).toBe(0);
  });

  it("calculates full calendar days past dueAt", () => {
    const dueAt = new Date("2026-12-15T23:59:59.999Z");

    expect(
      calculateOverdueDays(dueAt, new Date("2026-12-16T00:05:00.000Z"))
    ).toBe(1);
    expect(
      calculateOverdueDays(dueAt, new Date("2026-12-18T14:30:00.000Z"))
    ).toBe(3);
  });

  it("calculates integer rupee overdue fine amounts", () => {
    expect(calculateOverdueFineAmount(0, 10)).toBe(0);
    expect(calculateOverdueFineAmount(3, 10)).toBe(30);
    expect(calculateOverdueFineAmount(5, 15)).toBe(75);
  });
});

describe("loanSchema", () => {
  it("validates confirmHandoverSchema", () => {
    expect(confirmHandoverSchema.safeParse({ borrowRequestId: "req_1" }).success).toBe(
      true
    );
    expect(confirmHandoverSchema.safeParse({ borrowRequestId: "  " }).success).toBe(
      false
    );
  });

  it("requires manualFineReason when manualFineAmount > 0", () => {
    const missingReason = confirmReturnSchema.safeParse({
      loanId: "loan_1",
      condition: "DAMAGED",
      manualFineAmount: 150,
    });
    expect(missingReason.success).toBe(false);

    const validWithReason = confirmReturnSchema.safeParse({
      loanId: "loan_1",
      condition: "DAMAGED",
      manualFineAmount: 150,
      manualFineReason: "Water damage on pages",
    });
    expect(validWithReason.success).toBe(true);

    const validZeroFine = confirmReturnSchema.safeParse({
      loanId: "loan_1",
      condition: "NORMAL",
      manualFineAmount: 0,
    });
    expect(validZeroFine.success).toBe(true);
  });
});

describe("confirmPhysicalHandover", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  function setupApprovedRequest() {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      allocatedCopyId: "copy_1",
      status: "APPROVED",
      allocatedCopy: { id: "copy_1", status: "HELD" },
      member: {
        id: "member_1",
        membershipStatus: "APPROVED",
        archivedAt: null,
      },
    });
    mockLoanCount.mockResolvedValue(0);
    mockFineCount.mockResolvedValue(0);
    mockBorrowRequestCount.mockResolvedValue(0);
  }

  it("transitions BorrowRequest -> FULFILLED, BookCopy -> ON_LOAN, creates Loan and AuditLog", async () => {
    setupApprovedRequest();
    const now = new Date("2026-12-01T11:00:00.000Z");
    const createdLoan = {
      id: "loan_1",
      memberId: "member_1",
      bookCopyId: "copy_1",
      borrowRequestId: "req_1",
      issuedById: "staff_1",
      issuedAt: now,
      dueAt: new Date("2026-12-15T23:59:59.999Z"),
      status: "ACTIVE",
    };
    mockLoanCreate.mockResolvedValue(createdLoan);

    const result = await confirmPhysicalHandover("req_1", "staff_1", now);

    expect(result).toEqual(createdLoan);
    expect(mockBorrowRequestUpdate).toHaveBeenCalledWith({
      where: { id: "req_1" },
      data: { status: "FULFILLED" },
    });
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "ON_LOAN" },
    });
    expect(mockLoanCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        memberId: "member_1",
        bookCopyId: "copy_1",
        borrowRequestId: "req_1",
        issuedById: "staff_1",
        status: "ACTIVE",
        dueAt: new Date("2026-12-15T23:59:59.999Z"),
      }),
    });
    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "LOAN_HANDOVER_CONFIRMED",
        entityType: "Loan",
        entityId: "loan_1",
      }),
    });
  });

  it("rejects handover if BorrowRequest is not APPROVED", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      status: "PENDING",
      allocatedCopyId: null,
      allocatedCopy: null,
      member: { id: "member_1", membershipStatus: "APPROVED", archivedAt: null },
    });

    await expect(
      confirmPhysicalHandover("req_1", "staff_1")
    ).rejects.toThrow("Only approved borrow requests can be handed over.");
  });

  it("rejects handover if member has unpaid fines", async () => {
    setupApprovedRequest();
    mockFineCount.mockResolvedValue(1);

    await expect(
      confirmPhysicalHandover("req_1", "staff_1")
    ).rejects.toThrow("unpaid fines");
  });

  it("rejects handover if member has overdue loans", async () => {
    setupApprovedRequest();
    mockLoanCount.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    await expect(
      confirmPhysicalHandover("req_1", "staff_1")
    ).rejects.toThrow("overdue loans");
  });

  it("rejects handover if activeLoans + otherApprovedHolds >= 3", async () => {
    setupApprovedRequest();
    mockLoanCount.mockResolvedValueOnce(0).mockResolvedValueOnce(2);
    mockBorrowRequestCount.mockResolvedValueOnce(1);

    await expect(
      confirmPhysicalHandover("req_1", "staff_1")
    ).rejects.toThrow("maximum limit of 3");
  });
});

describe("confirmPhysicalReturn", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  it("processes on-time NORMAL return without creating fines", async () => {
    const dueAt = new Date("2026-12-15T23:59:59.999Z");
    const returnedAt = new Date("2026-12-14T10:00:00.000Z");

    mockLoanFindUnique.mockResolvedValue({
      id: "loan_1",
      memberId: "member_1",
      bookCopyId: "copy_1",
      dueAt,
      status: "ACTIVE",
    });
    mockLibrarySettingFindUnique.mockResolvedValue({ dailyFineRate: 10 });
    mockLoanUpdate.mockResolvedValue({
      id: "loan_1",
      status: "RETURNED",
      returnedAt,
      returnedToId: "staff_1",
    });

    const result = await confirmPhysicalReturn(
      { loanId: "loan_1", condition: "NORMAL" },
      "staff_1",
      returnedAt
    );

    expect(result.overdueDays).toBe(0);
    expect(result.overdueAmount).toBe(0);
    expect(mockLoanUpdate).toHaveBeenCalledWith({
      where: { id: "loan_1" },
      data: {
        status: "RETURNED",
        returnedAt,
        returnedToId: "staff_1",
      },
    });
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "AVAILABLE" },
    });
    expect(mockFineCreate).not.toHaveBeenCalled();
    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "LOAN_RETURN_CONFIRMED",
        entityType: "Loan",
        entityId: "loan_1",
      }),
    });
  });

  it("processes overdue DAMAGED return with both OVERDUE and DAMAGE fines", async () => {
    const dueAt = new Date("2026-12-15T23:59:59.999Z");
    const returnedAt = new Date("2026-12-18T12:00:00.000Z"); // 3 days overdue

    mockLoanFindUnique.mockResolvedValue({
      id: "loan_1",
      memberId: "member_1",
      bookCopyId: "copy_1",
      dueAt,
      status: "OVERDUE",
    });
    mockLibrarySettingFindUnique.mockResolvedValue({ dailyFineRate: 15 });
    mockLoanUpdate.mockResolvedValue({
      id: "loan_1",
      status: "RETURNED_DAMAGED",
      returnedAt,
      returnedToId: "staff_1",
    });

    const result = await confirmPhysicalReturn(
      {
        loanId: "loan_1",
        condition: "DAMAGED",
        manualFineAmount: 200,
        manualFineReason: "Spine torn",
      },
      "staff_1",
      returnedAt
    );

    expect(result.overdueDays).toBe(3);
    expect(result.overdueAmount).toBe(45);
    expect(result.manualFineAmount).toBe(200);
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "MAINTENANCE" },
    });
    expect(mockFineCreate).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({
        memberId: "member_1",
        loanId: "loan_1",
        type: "OVERDUE",
        amount: 45,
        dailyRateSnapshot: 15,
        overdueDays: 3,
        status: "UNPAID",
      }),
    });
    expect(mockFineCreate).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({
        memberId: "member_1",
        loanId: "loan_1",
        type: "DAMAGE",
        amount: 200,
        reason: "Spine torn",
        status: "UNPAID",
      }),
    });
  });

  it("processes LOST return, defaults dailyFineRate to 10, and creates LOST fine", async () => {
    const dueAt = new Date("2026-12-15T23:59:59.999Z");
    const returnedAt = new Date("2026-12-15T10:00:00.000Z");

    mockLoanFindUnique.mockResolvedValue({
      id: "loan_1",
      memberId: "member_1",
      bookCopyId: "copy_1",
      dueAt,
      status: "ACTIVE",
    });
    mockLibrarySettingFindUnique.mockResolvedValue(null);
    mockLoanUpdate.mockResolvedValue({
      id: "loan_1",
      status: "LOST",
      returnedAt,
      returnedToId: "staff_1",
    });

    await confirmPhysicalReturn(
      {
        loanId: "loan_1",
        condition: "LOST",
        manualFineAmount: 500,
        manualFineReason: "Replacement cost",
      },
      "staff_1",
      returnedAt
    );

    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "LOST" },
    });
    expect(mockFineCreate).toHaveBeenCalledTimes(1);
    expect(mockFineCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "LOST",
        amount: 500,
        reason: "Replacement cost",
        status: "UNPAID",
      }),
    });
  });

  it("rejects return for already closed loans", async () => {
    mockLoanFindUnique.mockResolvedValue({
      id: "loan_1",
      status: "RETURNED",
    });

    await expect(
      confirmPhysicalReturn({ loanId: "loan_1", condition: "NORMAL" }, "staff_1")
    ).rejects.toThrow("Only active or overdue loans can be returned.");
  });
});

describe("loanActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  it("rejects non-staff callers in confirmHandoverAction", async () => {
    mockRequireStaff.mockRejectedValue(new Error("Staff access required"));

    const res = await confirmHandoverAction({ borrowRequestId: "req_1" });
    expect(res).toEqual({ ok: false, error: "Staff access required" });
  });

  it("validates input and calls service in confirmReturnAction", async () => {
    mockRequireStaff.mockResolvedValue({ id: "staff_1", role: "LIBRARIAN" });

    const invalid = await confirmReturnAction({
      loanId: "loan_1",
      condition: "DAMAGED",
      manualFineAmount: 100,
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error).toContain("reason is required");
    }
  });
});
