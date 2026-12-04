import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { recordAuditLog } from "@/shared/audit/auditLog";
import { prisma } from "@/shared/db/prisma";
import { normalizeIsbn } from "@/shared/utils/isbn";
import type {
  AddBookCopyInput,
  ArchiveBookInput,
  CreateBookInput,
  TransitionCopyStatusInput,
  UpdateBookInput,
} from "../schemas/inventorySchema";

type ParsedCreateBookInput = CreateBookInput & { categoryIds: string[] };
type ParsedUpdateBookInput = UpdateBookInput & { categoryIds: string[] };

function generateCopyCode(): string {
  return `COPY-${randomBytes(4).toString("hex").toUpperCase()}`;
}

async function ensureUniqueIsbn(
  db: Pick<Prisma.TransactionClient, "book">,
  isbn: string | null,
  excludeBookId?: string
): Promise<void> {
  if (!isbn) {
    return;
  }

  const duplicate = await db.book.findFirst({
    where: {
      isbn,
      ...(excludeBookId ? { id: { not: excludeBookId } } : {}),
    },
  });

  if (duplicate) {
    throw new Error("A book with this ISBN already exists");
  }
}

function dedupeCategoryIds(categoryIds: string[]): string[] {
  return Array.from(new Set(categoryIds.filter(Boolean)));
}

export async function listBooksForAdmin(filters?: {
  search?: string;
  includeArchived?: boolean;
}) {
  const search = filters?.search?.trim();
  const includeArchived = filters?.includeArchived ?? false;

  return prisma.book.findMany({
    where: {
      ...(includeArchived ? {} : { archivedAt: null }),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { author: { contains: search, mode: "insensitive" } },
              { isbn: { contains: normalizeIsbn(search) ?? search, mode: "insensitive" } },
              { shelfLocation: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ archivedAt: "asc" }, { createdAt: "desc" }],
    include: {
      categories: {
        include: {
          category: {
            select: {
              id: true,
              name: true,
              isActive: true,
            },
          },
        },
      },
      copies: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function listCategoriesForInventory() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
    },
  });
}

export async function createBook(
  input: ParsedCreateBookInput,
  actorId: string
) {
  const normalizedIsbn = normalizeIsbn(input.isbn);
  const uniqueCategoryIds = dedupeCategoryIds(input.categoryIds);

  return prisma.$transaction(async (tx) => {
    await ensureUniqueIsbn(tx, normalizedIsbn);

    const book = await tx.book.create({
      data: {
        title: input.title,
        author: input.author,
        language: input.language || null,
        isbn: normalizedIsbn,
        publisher: input.publisher || null,
        publicationYear: input.publicationYear ?? null,
        description: input.description || null,
        shelfLocation: input.shelfLocation,
        coverImageUrl: input.coverImageUrl || null,
        categories: {
          create: uniqueCategoryIds.map((categoryId) => ({ categoryId })),
        },
      },
    });

    await recordAuditLog(
      {
        actorId,
        action: "BOOK_CREATED",
        entityType: "Book",
        entityId: book.id,
        metadata: {
          title: book.title,
          isbn: normalizedIsbn,
          categoryIds: uniqueCategoryIds,
        },
      },
      tx
    );

    return book;
  });
}

export async function updateBook(
  input: ParsedUpdateBookInput,
  actorId: string
) {
  const normalizedIsbn = normalizeIsbn(input.isbn);
  const uniqueCategoryIds = dedupeCategoryIds(input.categoryIds);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.book.findUnique({
      where: { id: input.id },
    });
    if (!existing) {
      throw new Error("Book not found");
    }

    await ensureUniqueIsbn(tx, normalizedIsbn, input.id);

    await tx.bookCategory.deleteMany({
      where: { bookId: input.id },
    });

    const updated = await tx.book.update({
      where: { id: input.id },
      data: {
        title: input.title,
        author: input.author,
        language: input.language || null,
        isbn: normalizedIsbn,
        publisher: input.publisher || null,
        publicationYear: input.publicationYear ?? null,
        description: input.description || null,
        shelfLocation: input.shelfLocation,
        coverImageUrl: input.coverImageUrl || null,
        categories: {
          create: uniqueCategoryIds.map((categoryId) => ({ categoryId })),
        },
      },
    });

    await recordAuditLog(
      {
        actorId,
        action: "BOOK_UPDATED",
        entityType: "Book",
        entityId: updated.id,
        metadata: {
          title: updated.title,
          isbn: normalizedIsbn,
          categoryIds: uniqueCategoryIds,
        },
      },
      tx
    );

    return updated;
  });
}

export async function archiveBook(input: ArchiveBookInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.book.findUnique({
      where: { id: input.id },
    });
    if (!existing) {
      throw new Error("Book not found");
    }
    if (existing.archivedAt) {
      throw new Error("Book is already archived");
    }

    const activeCopyCount = await tx.bookCopy.count({
      where: {
        bookId: input.id,
        status: { in: ["HELD", "ON_LOAN"] },
      },
    });
    if (activeCopyCount > 0) {
      throw new Error(
        "Cannot archive a book while copies are held or on loan"
      );
    }

    const archived = await tx.book.update({
      where: { id: input.id },
      data: { archivedAt: new Date() },
    });

    await recordAuditLog(
      {
        actorId,
        action: "BOOK_ARCHIVED",
        entityType: "Book",
        entityId: archived.id,
        metadata: {
          title: archived.title,
        },
      },
      tx
    );

    return archived;
  });
}

export async function addBookCopy(input: AddBookCopyInput, actorId: string) {
  return prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({
      where: { id: input.bookId },
    });
    if (!book) {
      throw new Error("Book not found");
    }
    if (book.archivedAt) {
      throw new Error("Cannot add copies to an archived book");
    }

    const copy = await tx.bookCopy.create({
      data: {
        bookId: input.bookId,
        copyCode: generateCopyCode(),
        barcode: input.barcode || null,
        conditionNotes: input.conditionNotes || null,
        status: "AVAILABLE",
      },
    });

    await recordAuditLog(
      {
        actorId,
        action: "BOOK_COPY_ADDED",
        entityType: "BookCopy",
        entityId: copy.id,
        metadata: {
          bookId: input.bookId,
          copyCode: copy.copyCode,
        },
      },
      tx
    );

    return copy;
  });
}

export async function transitionBookCopyStatus(
  input: TransitionCopyStatusInput,
  actorId: string
) {
  return prisma.$transaction(async (tx) => {
    const copy = await tx.bookCopy.findUnique({
      where: { id: input.copyId },
    });
    if (!copy) {
      throw new Error("Book copy not found");
    }
    if (copy.status === "HELD" || copy.status === "ON_LOAN") {
      throw new Error(
        "Cannot change status of a copy that is currently held or on loan"
      );
    }

    const updated = await tx.bookCopy.update({
      where: { id: input.copyId },
      data: {
        status: input.status,
        ...(input.conditionNotes !== undefined
          ? { conditionNotes: input.conditionNotes || null }
          : {}),
      },
    });

    await recordAuditLog(
      {
        actorId,
        action: "BOOK_COPY_STATUS_CHANGED",
        entityType: "BookCopy",
        entityId: updated.id,
        metadata: {
          bookId: copy.bookId,
          copyCode: copy.copyCode,
          fromStatus: copy.status,
          toStatus: input.status,
        },
      },
      tx
    );

    return updated;
  });
}
