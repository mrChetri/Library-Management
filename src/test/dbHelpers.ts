import { prisma } from "@/shared/db/prisma";

/**
 * Clears all application tables on the isolated test database so each
 * integration test starts from a known empty state.
 */
export async function resetTestDatabase(): Promise<void> {
  // TRUNCATE deletes all rows fast; CASCADE also clears linked child rows.
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "AuditLog",
      "Notification",
      "FinePayment",
      "Fine",
      "Loan",
      "BorrowRequest",
      "BookCopy",
      "BookCategory",
      "Book",
      "Category",
      "LibrarySetting",
      "UserProfile"
    RESTART IDENTITY CASCADE;
  `);
}

/**
 * Inserts a staff UserProfile row so operations that write AuditLog entries
 * satisfy the AuditLog.actorId foreign key constraint.
 */
export async function createTestStaffUser(overrides?: {
  clerkUserId?: string;
  email?: string;
  fullName?: string;
}) {
  return prisma.userProfile.create({
    data: {
      clerkUserId: overrides?.clerkUserId ?? "clerk_test_staff_1",
      email: overrides?.email ?? "staff@test.local",
      fullName: overrides?.fullName ?? "Test Librarian",
      role: "LIBRARIAN",
      membershipStatus: "APPROVED",
    },
  });
}

/**
 * Inserts an approved library member who is eligible to borrow books.
 */
export async function createTestMember(overrides?: {
  clerkUserId?: string;
  email?: string;
  fullName?: string;
  membershipNumber?: string;
}) {
  return prisma.userProfile.create({
    data: {
      clerkUserId: overrides?.clerkUserId ?? "clerk_test_member_1",
      email: overrides?.email ?? "member@test.local",
      fullName: overrides?.fullName ?? "Test Member",
      role: "MEMBER",
      membershipStatus: "APPROVED",
      membershipNumber: overrides?.membershipNumber ?? "MEM-TEST-001",
    },
  });
}

/**
 * Creates a Book and 1 AVAILABLE BookCopy in one helper so tests stay short.
 */
export async function createTestBookWithCopy(overrides?: {
  title?: string;
  copyCode?: string;
}) {
  const book = await prisma.book.create({
    data: {
      title: overrides?.title ?? "Test Book",
      author: "Test Author",
      shelfLocation: "Rack A-1",
    },
  });

  const copy = await prisma.bookCopy.create({
    data: {
      bookId: book.id, // Foreign key linking this physical copy to the Book above
      copyCode: overrides?.copyCode ?? `COPY-${Date.now()}`,
      status: "AVAILABLE",
    },
  });

  return { book, copy };
}

/**
 * Creates the default LibrarySetting row (fine rate & hold window).
 */
export async function createTestLibrarySettings() {
  return prisma.librarySetting.create({
    data: {
      id: "default",
      dailyFineRate: 10,
      holdExpiryDays: 2,
    },
  });
}
