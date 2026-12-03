import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import {
  createBookAction,
  updateBookAction,
  archiveBookAction,
  addBookCopyAction,
  transitionCopyStatusAction,
} from "../actions/inventoryActions";

const mockRequireStaff = vi.fn();
const mockRevalidatePath = vi.fn();
const mockRecordAuditLog = vi.fn();

const mockBookFindFirst = vi.fn();
const mockBookFindUnique = vi.fn();
const mockBookCreate = vi.fn();
const mockBookUpdate = vi.fn();
const mockBookCategoryDeleteMany = vi.fn();
const mockBookCopyCount = vi.fn();
const mockBookCopyFindUnique = vi.fn();
const mockBookCopyCreate = vi.fn();
const mockBookCopyUpdate = vi.fn();

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireStaff: () => mockRequireStaff(),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/audit/auditLog", () => ({
  recordAuditLog: (...args: unknown[]) => mockRecordAuditLog(...args),
}));

vi.mock("@/shared/db/prisma", () => {
  const tx = {
    book: {
      findFirst: (...args: unknown[]) => mockBookFindFirst(...args),
      findUnique: (...args: unknown[]) => mockBookFindUnique(...args),
      create: (...args: unknown[]) => mockBookCreate(...args),
      update: (...args: unknown[]) => mockBookUpdate(...args),
    },
    bookCategory: {
      deleteMany: (...args: unknown[]) => mockBookCategoryDeleteMany(...args),
    },
    bookCopy: {
      count: (...args: unknown[]) => mockBookCopyCount(...args),
      findUnique: (...args: unknown[]) => mockBookCopyFindUnique(...args),
      create: (...args: unknown[]) => mockBookCopyCreate(...args),
      update: (...args: unknown[]) => mockBookCopyUpdate(...args),
    },
  };

  return {
    prisma: {
      ...tx,
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
        callback(tx)
      ),
    },
  };
});

describe("inventoryActions (Librarian & Super Admin)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireStaff.mockResolvedValue({
      id: "staff_1",
      role: "LIBRARIAN",
    });
  });

  it("blocks non-staff users across all inventory actions", async () => {
    mockRequireStaff.mockRejectedValue(
      new AuthError("FORBIDDEN", "Staff access required", 403)
    );

    const createRes = await createBookAction({
      title: "The Left Hand of Darkness",
      author: "Ursula K. Le Guin",
      shelfLocation: "SF-01",
      categoryIds: [],
    });
    expect(createRes).toEqual({ ok: false, error: "Staff access required" });

    const updateRes = await updateBookAction({
      id: "book_1",
      title: "Updated",
      author: "Author",
      shelfLocation: "A-1",
      categoryIds: [],
    });
    expect(updateRes).toEqual({ ok: false, error: "Staff access required" });

    const archiveRes = await archiveBookAction({ id: "book_1" });
    expect(archiveRes).toEqual({ ok: false, error: "Staff access required" });

    const copyRes = await addBookCopyAction({ bookId: "book_1" });
    expect(copyRes).toEqual({ ok: false, error: "Staff access required" });

    const statusRes = await transitionCopyStatusAction({
      copyId: "copy_1",
      status: "MAINTENANCE",
    });
    expect(statusRes).toEqual({ ok: false, error: "Staff access required" });

    expect(mockBookCreate).not.toHaveBeenCalled();
    expect(mockBookUpdate).not.toHaveBeenCalled();
    expect(mockBookCopyCreate).not.toHaveBeenCalled();
    expect(mockRecordAuditLog).not.toHaveBeenCalled();
  });

  it("normalizes ISBN, enforces uniqueness, creates book with categories, and records audit log", async () => {
    mockBookFindFirst.mockResolvedValue(null);
    mockBookCreate.mockResolvedValue({
      id: "book_new",
      title: "Dune",
      author: "Frank Herbert",
      isbn: "9780441172719",
      shelfLocation: "SF-12",
    });

    const result = await createBookAction({
      title: "Dune",
      author: "Frank Herbert",
      isbn: "978-0-441-17271-9",
      publisher: "Ace",
      publicationYear: 1965,
      shelfLocation: "SF-12",
      categoryIds: ["cat_sf", "cat_sf"],
    });

    expect(result.ok).toBe(true);
    expect(mockBookFindFirst).toHaveBeenCalledWith({
      where: { isbn: "9780441172719" },
    });
    expect(mockBookCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: "Dune",
        author: "Frank Herbert",
        isbn: "9780441172719",
        shelfLocation: "SF-12",
        categories: {
          create: [{ categoryId: "cat_sf" }],
        },
      }),
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "staff_1",
        action: "BOOK_CREATED",
        entityType: "Book",
        entityId: "book_new",
      }),
      expect.anything()
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/books");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/catalogue");
  });

  it("rejects duplicate normalized ISBN on createBookAction", async () => {
    mockBookFindFirst.mockResolvedValue({ id: "book_existing" });

    const result = await createBookAction({
      title: "Dune",
      author: "Frank Herbert",
      isbn: "978-0-441-17271-9",
      shelfLocation: "SF-12",
      categoryIds: [],
    });

    expect(result).toEqual({
      ok: false,
      error: "A book with this ISBN already exists",
    });
    expect(mockBookCreate).not.toHaveBeenCalled();
    expect(mockRecordAuditLog).not.toHaveBeenCalled();
  });

  it("updates book details, checks ISBN uniqueness excluding self, and records audit log", async () => {
    mockBookFindUnique.mockResolvedValue({
      id: "book_1",
      title: "Dune",
      archivedAt: null,
    });
    mockBookFindFirst.mockResolvedValue(null);
    mockBookUpdate.mockResolvedValue({
      id: "book_1",
      title: "Dune (Deluxe)",
      author: "Frank Herbert",
      isbn: "9780441172719",
      shelfLocation: "SF-14",
    });

    const result = await updateBookAction({
      id: "book_1",
      title: "Dune (Deluxe)",
      author: "Frank Herbert",
      isbn: "978 0 441 17271 9",
      shelfLocation: "SF-14",
      categoryIds: ["cat_classic"],
    });

    expect(result.ok).toBe(true);
    expect(mockBookFindFirst).toHaveBeenCalledWith({
      where: {
        isbn: "9780441172719",
        id: { not: "book_1" },
      },
    });
    expect(mockBookCategoryDeleteMany).toHaveBeenCalledWith({
      where: { bookId: "book_1" },
    });
    expect(mockBookUpdate).toHaveBeenCalledWith({
      where: { id: "book_1" },
      data: expect.objectContaining({
        title: "Dune (Deluxe)",
        isbn: "9780441172719",
        shelfLocation: "SF-14",
        categories: {
          create: [{ categoryId: "cat_classic" }],
        },
      }),
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "staff_1",
        action: "BOOK_UPDATED",
        entityType: "Book",
        entityId: "book_1",
      }),
      expect.anything()
    );
  });

  it("blocks archiving a book when any BookCopy is HELD or ON_LOAN", async () => {
    mockBookFindUnique.mockResolvedValue({
      id: "book_1",
      title: "Dune",
      archivedAt: null,
    });
    mockBookCopyCount.mockResolvedValue(1);

    const result = await archiveBookAction({ id: "book_1" });

    expect(result).toEqual({
      ok: false,
      error: "Cannot archive a book while copies are held or on loan",
    });
    expect(mockBookCopyCount).toHaveBeenCalledWith({
      where: {
        bookId: "book_1",
        status: { in: ["HELD", "ON_LOAN"] },
      },
    });
    expect(mockBookUpdate).not.toHaveBeenCalled();
    expect(mockRecordAuditLog).not.toHaveBeenCalled();
  });

  it("archives a book when no copies are HELD or ON_LOAN and records audit log", async () => {
    mockBookFindUnique.mockResolvedValue({
      id: "book_1",
      title: "Dune",
      archivedAt: null,
    });
    mockBookCopyCount.mockResolvedValue(0);
    mockBookUpdate.mockResolvedValue({
      id: "book_1",
      title: "Dune",
      archivedAt: new Date("2026-12-01T00:00:00Z"),
    });

    const result = await archiveBookAction({ id: "book_1" });

    expect(result.ok).toBe(true);
    expect(mockBookUpdate).toHaveBeenCalledWith({
      where: { id: "book_1" },
      data: { archivedAt: expect.any(Date) },
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "staff_1",
        action: "BOOK_ARCHIVED",
        entityType: "Book",
        entityId: "book_1",
      }),
      expect.anything()
    );
  });

  it("adds a BookCopy with generated copyCode and records audit log", async () => {
    mockBookFindUnique.mockResolvedValue({
      id: "book_1",
      title: "Dune",
      archivedAt: null,
    });
    mockBookCopyCreate.mockResolvedValue({
      id: "copy_1",
      bookId: "book_1",
      copyCode: "COPY-1234ABCD",
      barcode: "BC-999",
      conditionNotes: "Mint",
      status: "AVAILABLE",
    });

    const result = await addBookCopyAction({
      bookId: "book_1",
      barcode: "BC-999",
      conditionNotes: "Mint",
    });

    expect(result.ok).toBe(true);
    expect(mockBookCopyCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        bookId: "book_1",
        copyCode: expect.stringMatching(/^COPY-[A-Z0-9]+$/),
        barcode: "BC-999",
        conditionNotes: "Mint",
        status: "AVAILABLE",
      }),
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "staff_1",
        action: "BOOK_COPY_ADDED",
        entityType: "BookCopy",
        entityId: "copy_1",
      }),
      expect.anything()
    );
  });

  it("blocks transitioning HELD or ON_LOAN copies directly via inventory", async () => {
    mockBookCopyFindUnique.mockResolvedValue({
      id: "copy_1",
      bookId: "book_1",
      copyCode: "COPY-001",
      status: "ON_LOAN",
    });

    const result = await transitionCopyStatusAction({
      copyId: "copy_1",
      status: "MAINTENANCE",
      conditionNotes: "Damaged spine",
    });

    expect(result).toEqual({
      ok: false,
      error:
        "Cannot change status of a copy that is currently held or on loan",
    });
    expect(mockBookCopyUpdate).not.toHaveBeenCalled();
    expect(mockRecordAuditLog).not.toHaveBeenCalled();
  });

  it("transitions an AVAILABLE copy to MAINTENANCE and records audit log", async () => {
    mockBookCopyFindUnique.mockResolvedValue({
      id: "copy_1",
      bookId: "book_1",
      copyCode: "COPY-001",
      status: "AVAILABLE",
    });
    mockBookCopyUpdate.mockResolvedValue({
      id: "copy_1",
      bookId: "book_1",
      copyCode: "COPY-001",
      status: "MAINTENANCE",
      conditionNotes: "Needs rebinding",
    });

    const result = await transitionCopyStatusAction({
      copyId: "copy_1",
      status: "MAINTENANCE",
      conditionNotes: "Needs rebinding",
    });

    expect(result.ok).toBe(true);
    expect(mockBookCopyUpdate).toHaveBeenCalledWith({
      where: { id: "copy_1" },
      data: {
        status: "MAINTENANCE",
        conditionNotes: "Needs rebinding",
      },
    });
    expect(mockRecordAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: "staff_1",
        action: "BOOK_COPY_STATUS_CHANGED",
        entityType: "BookCopy",
        entityId: "copy_1",
        metadata: expect.objectContaining({
          fromStatus: "AVAILABLE",
          toStatus: "MAINTENANCE",
        }),
      }),
      expect.anything()
    );
  });
});
