import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  evaluateBorrowEligibility,
  evaluateBorrowEligibilityRules,
} from "../services/eligibilityService";
import {
  approveBorrowRequest,
  cancelBorrowRequest,
  rejectBorrowRequest,
  submitBorrowRequest,
} from "../services/borrowingService";

const mockUserProfileFindUnique = vi.fn();
const mockLoanCount = vi.fn();
const mockFineCount = vi.fn();
const mockBorrowRequestCount = vi.fn();
const mockBorrowRequestFindUnique = vi.fn();
const mockBorrowRequestCreate = vi.fn();
const mockBorrowRequestUpdate = vi.fn();
const mockBookFindUnique = vi.fn();
const mockBookCopyCount = vi.fn();
const mockBookCopyUpdate = vi.fn();
const mockLibrarySettingFindUnique = vi.fn();
const mockAuditLogCreate = vi.fn();
const mockQueryRaw = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    userProfile: {
      findUnique: (...args: unknown[]) => mockUserProfileFindUnique(...args),
    },
    loan: {
      count: (...args: unknown[]) => mockLoanCount(...args),
    },
    fine: {
      count: (...args: unknown[]) => mockFineCount(...args),
    },
    borrowRequest: {
      count: (...args: unknown[]) => mockBorrowRequestCount(...args),
      findUnique: (...args: unknown[]) => mockBorrowRequestFindUnique(...args),
      create: (...args: unknown[]) => mockBorrowRequestCreate(...args),
      update: (...args: unknown[]) => mockBorrowRequestUpdate(...args),
    },
    book: {
      findUnique: (...args: unknown[]) => mockBookFindUnique(...args),
    },
    bookCopy: {
      count: (...args: unknown[]) => mockBookCopyCount(...args),
      update: (...args: unknown[]) => mockBookCopyUpdate(...args),
    },
    librarySetting: {
      findUnique: (...args: unknown[]) => mockLibrarySettingFindUnique(...args),
    },
    auditLog: {
      create: (...args: unknown[]) => mockAuditLogCreate(...args),
    },
    $queryRaw: (...args: unknown[]) => mockQueryRaw(...args),
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

function setupEligibleDbMocks() {
  mockUserProfileFindUnique.mockResolvedValue({
    id: "member_1",
    membershipStatus: "APPROVED",
    archivedAt: null,
  });
  mockLoanCount.mockResolvedValue(0);
  mockFineCount.mockResolvedValue(0);
  mockBorrowRequestCount.mockResolvedValue(0);
}

describe("evaluateBorrowEligibilityRules", () => {
  const baseSnapshot = {
    membershipStatus: "APPROVED" as const,
    archivedAt: null,
    overdueLoansCount: 0,
    unpaidFinesCount: 0,
    activeLoansCount: 0,
    approvedHoldsCount: 0,
    pendingRequestsCount: 0,
    duplicateOpenRequestCount: 0,
    duplicateActiveLoanCount: 0,
  };

  it("returns eligible when all rules pass", () => {
    expect(
      evaluateBorrowEligibilityRules({
        ...baseSnapshot,
        activeLoansCount: 1,
        approvedHoldsCount: 1,
        pendingRequestsCount: 2,
      })
    ).toEqual({ eligible: true, reasons: [] });
  });

  it("blocks non-APPROVED membership statuses", () => {
    for (const status of ["NONE", "PENDING", "REJECTED", "SUSPENDED"] as const) {
      const result = evaluateBorrowEligibilityRules({
        ...baseSnapshot,
        membershipStatus: status,
      });
      expect(result.eligible).toBe(false);
      expect(result.reasons.length).toBe(1);
    }
  });

  it("blocks overdue loans and unpaid fines", () => {
    const result = evaluateBorrowEligibilityRules({
      ...baseSnapshot,
      overdueLoansCount: 1,
      unpaidFinesCount: 2,
    });
    expect(result.eligible).toBe(false);
    expect(result.reasons).toHaveLength(2);
  });

  it("enforces activeLoans + approvedHolds < 3 and openRequests < 5", () => {
    const atHoldCap = evaluateBorrowEligibilityRules({
      ...baseSnapshot,
      activeLoansCount: 2,
      approvedHoldsCount: 1,
    });
    expect(atHoldCap.eligible).toBe(false);
    expect(atHoldCap.reasons[0]).toContain("3 active loans and approved holds");

    const atOpenCap = evaluateBorrowEligibilityRules({
      ...baseSnapshot,
      pendingRequestsCount: 4,
      approvedHoldsCount: 1,
    });
    expect(atOpenCap.eligible).toBe(false);
    expect(atOpenCap.reasons[0]).toContain("5 open borrow requests");
  });

  it("blocks duplicate open request or active loan for the same book", () => {
    const dupReq = evaluateBorrowEligibilityRules({
      ...baseSnapshot,
      duplicateOpenRequestCount: 1,
    });
    expect(dupReq.eligible).toBe(false);
    expect(dupReq.reasons[0]).toContain("open borrow request");

    const dupLoan = evaluateBorrowEligibilityRules({
      ...baseSnapshot,
      duplicateActiveLoanCount: 1,
    });
    expect(dupLoan.eligible).toBe(false);
    expect(dupLoan.reasons[0]).toContain("active loan");
  });
});

describe("borrowingService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupEligibleDbMocks();
    mockTransaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          userProfile: { findUnique: mockUserProfileFindUnique },
          loan: { count: mockLoanCount },
          fine: { count: mockFineCount },
          borrowRequest: {
            count: mockBorrowRequestCount,
            findUnique: mockBorrowRequestFindUnique,
            update: mockBorrowRequestUpdate,
          },
          bookCopy: { update: mockBookCopyUpdate },
          librarySetting: { findUnique: mockLibrarySettingFindUnique },
          auditLog: { create: mockAuditLogCreate },
          $queryRaw: mockQueryRaw,
        })
    );
  });

  it("evaluates DB-backed borrow eligibility", async () => {
    const result = await evaluateBorrowEligibility("member_1", "book_1");
    expect(result).toEqual({ eligible: true, reasons: [] });
    expect(mockLoanCount).toHaveBeenCalledTimes(3);
    expect(mockFineCount).toHaveBeenCalledTimes(1);
    expect(mockBorrowRequestCount).toHaveBeenCalledTimes(3);
  });

  it("submits a PENDING borrow request when eligible and copy is available", async () => {
    mockBookFindUnique.mockResolvedValue({ id: "book_1", archivedAt: null });
    mockBookCopyCount.mockResolvedValue(2);
    mockBorrowRequestCreate.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "PENDING",
    });

    const created = await submitBorrowRequest("member_1", "book_1");
    expect(created.status).toBe("PENDING");
    expect(mockBorrowRequestCreate).toHaveBeenCalledWith({
      data: {
        memberId: "member_1",
        bookId: "book_1",
        status: "PENDING",
      },
    });
  });

  it("rejects borrow submission when no available copies exist", async () => {
    mockBookFindUnique.mockResolvedValue({ id: "book_1", archivedAt: null });
    mockBookCopyCount.mockResolvedValue(0);

    await expect(submitBorrowRequest("member_1", "book_1")).rejects.toThrow(
      "No available copies remain for this book."
    );
    expect(mockBorrowRequestCreate).not.toHaveBeenCalled();
  });

  it("approves a PENDING request atomically with FOR UPDATE copy locking and AuditLog", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "PENDING",
      allocatedCopyId: null,
    });
    mockQueryRaw.mockResolvedValue([{ id: "copy_1" }]);
    mockLibrarySettingFindUnique.mockResolvedValue({ holdExpiryDays: 3 });
    mockBookCopyUpdate.mockResolvedValue({ id: "copy_1", status: "HELD" });
    mockBorrowRequestUpdate.mockImplementation(async ({ data }) => ({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      ...data,
    }));

    const result = await approveBorrowRequest("req_1", "staff_1");

    expect(mockQueryRaw).toHaveBeenCalledTimes(1);
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "HELD" },
    });
    expect(result.status).toBe("APPROVED");
    expect(result.allocatedCopyId).toBe("copy_1");
    expect(result.reviewedById).toBe("staff_1");
    expect(result.approvedAt).toBeInstanceOf(Date);
    expect(result.holdExpiresAt).toBeInstanceOf(Date);
    const diffDays = Math.round(
      (result.holdExpiresAt!.getTime() - result.approvedAt!.getTime()) /
        (24 * 60 * 60 * 1000)
    );
    expect(diffDays).toBe(3);

    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "BORROW_REQUEST_APPROVED",
        entityType: "BorrowRequest",
        entityId: "req_1",
      }),
    });
  });

  it("fails approval when no AVAILABLE copy can be locked", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "PENDING",
    });
    mockQueryRaw.mockResolvedValue([]);

    await expect(approveBorrowRequest("req_1", "staff_1")).rejects.toThrow(
      "No available copies remain for this book."
    );
    expect(mockBookCopyUpdate).not.toHaveBeenCalled();
    expect(mockAuditLogCreate).not.toHaveBeenCalled();
  });

  it("rejects a PENDING request with reason and writes AuditLog", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "PENDING",
    });
    mockBorrowRequestUpdate.mockResolvedValue({
      id: "req_1",
      status: "REJECTED",
      decisionReason: "Copy damaged",
      reviewedById: "staff_1",
    });

    const result = await rejectBorrowRequest(
      "req_1",
      "staff_1",
      "  Copy damaged  "
    );
    expect(result.status).toBe("REJECTED");
    expect(mockBorrowRequestUpdate).toHaveBeenCalledWith({
      where: { id: "req_1" },
      data: {
        status: "REJECTED",
        reviewedById: "staff_1",
        decisionReason: "Copy damaged",
      },
    });
    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "BORROW_REQUEST_REJECTED",
        entityType: "BorrowRequest",
        entityId: "req_1",
      }),
    });
  });

  it("releases held BookCopy to AVAILABLE when member cancels an APPROVED hold", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "APPROVED",
      allocatedCopyId: "copy_1",
    });
    mockBorrowRequestUpdate.mockResolvedValue({
      id: "req_1",
      status: "CANCELLED",
    });

    const result = await cancelBorrowRequest("req_1", {
      id: "member_1",
      role: "MEMBER",
    });

    expect(result.status).toBe("CANCELLED");
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "AVAILABLE" },
    });
    expect(mockAuditLogCreate).not.toHaveBeenCalled();
  });

  it("prevents member from cancelling another member's request", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_2",
      bookId: "book_1",
      status: "PENDING",
      allocatedCopyId: null,
    });

    await expect(
      cancelBorrowRequest("req_1", { id: "member_1", role: "MEMBER" })
    ).rejects.toThrow("You can only cancel your own borrow requests.");
  });

  it("allows staff to cancel an APPROVED hold, releasing copy and writing AuditLog", async () => {
    mockBorrowRequestFindUnique.mockResolvedValue({
      id: "req_1",
      memberId: "member_1",
      bookId: "book_1",
      status: "APPROVED",
      allocatedCopyId: "copy_1",
    });
    mockBorrowRequestUpdate.mockResolvedValue({
      id: "req_1",
      status: "CANCELLED",
    });

    await cancelBorrowRequest("req_1", { id: "staff_1", role: "LIBRARIAN" });

    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: { status: "AVAILABLE" },
    });
    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "BORROW_HOLD_CANCELLED",
        entityType: "BorrowRequest",
        entityId: "req_1",
      }),
    });
  });
});
