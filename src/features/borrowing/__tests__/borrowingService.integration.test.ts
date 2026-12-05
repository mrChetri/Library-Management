import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/shared/db/prisma";
import {
  approveBorrowRequest,
  cancelBorrowRequest,
  rejectBorrowRequest,
  submitBorrowRequest,
} from "../services/borrowingService";
import {
  createTestBookWithCopy,
  createTestLibrarySettings,
  createTestMember,
  createTestStaffUser,
  resetTestDatabase,
} from "@/test/dbHelpers";

describe("borrowingService (real Postgres integration)", () => {
  // Wipe all test tables before every test so tests never affect each other.
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("submits a borrow request and approves it, marking the copy as HELD", async () => {
    await createTestLibrarySettings();
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const { book, copy } = await createTestBookWithCopy({ copyCode: "BOR-001" });

    // 1. Member submits a borrow request (starts as PENDING)
    const request = await submitBorrowRequest(member.id, book.id);
    expect(request.status).toBe("PENDING");
    expect(request.bookId).toBe(book.id);

    // 2. Staff approves the request -> allocates the available copy & marks it HELD
    const approved = await approveBorrowRequest(request.id, staff.id);
    expect(approved.status).toBe("APPROVED");
    expect(approved.allocatedCopyId).toBe(copy.id);

    // 3. Re-read the copy from Postgres to confirm its status really changed to HELD
    const copyInDb = await prisma.bookCopy.findUnique({ where: { id: copy.id } });
    expect(copyInDb?.status).toBe("HELD");
  });

  it("rejects a pending borrow request with a reason and keeps the copy AVAILABLE", async () => {
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const { book, copy } = await createTestBookWithCopy({ copyCode: "BOR-002" });

    const request = await submitBorrowRequest(member.id, book.id);
    const rejected = await rejectBorrowRequest(
      request.id,
      staff.id,
      "Book reserved for class",
    );

    expect(rejected.status).toBe("REJECTED");
    expect(rejected.decisionReason).toBe("Book reserved for class");

    const copyInDb = await prisma.bookCopy.findUnique({ where: { id: copy.id } });
    expect(copyInDb?.status).toBe("AVAILABLE");
  });

  it("cancels an approved request and releases the HELD copy back to AVAILABLE", async () => {
    await createTestLibrarySettings();
    const staff = await createTestStaffUser();
    const member = await createTestMember();
    const { book, copy } = await createTestBookWithCopy({ copyCode: "BOR-003" });

    const request = await submitBorrowRequest(member.id, book.id);
    await approveBorrowRequest(request.id, staff.id);

    // Member cancels after approval -> held copy should be released back to AVAILABLE
    const cancelled = await cancelBorrowRequest(request.id, {
      id: member.id,
      role: member.role,
    });
    expect(cancelled.status).toBe("CANCELLED");

    const copyInDb = await prisma.bookCopy.findUnique({ where: { id: copy.id } });
    expect(copyInDb?.status).toBe("AVAILABLE");
  });
});
