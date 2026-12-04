import type { BookCopyStatus, Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import { normalizeIsbn } from "@/shared/utils/isbn";
import type {
  CatalogueBookDetail,
  CatalogueBookItem,
  CatalogueCategorySummary,
  CatalogueSearchFilters,
} from "../types/catalogueTypes";

interface BookWithRelations {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  publisher: string | null;
  publicationYear: number | null;
  description: string | null;
  shelfLocation: string;
  coverImageUrl: string | null;
  createdAt: Date;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
      isActive: boolean;
    };
  }>;
  copies: Array<{
    id: string;
    status: BookCopyStatus;
  }>;
}

const BOOK_PUBLIC_INCLUDE = {
  categories: {
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          isActive: true,
        },
      },
    },
  },
  copies: {
    select: {
      id: true,
      status: true,
    },
  },
} satisfies Prisma.BookInclude;

function mapBookToCatalogueItem(book: BookWithRelations): CatalogueBookItem {
  const activeCategories = book.categories
    .filter((entry) => entry.category.isActive)
    .map((entry) => ({
      id: entry.category.id,
      name: entry.category.name,
      slug: entry.category.slug,
    }));

  const availableCopiesCount = book.copies.filter(
    (copy) => copy.status === "AVAILABLE"
  ).length;

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    shelfLocation: book.shelfLocation,
    coverImageUrl: book.coverImageUrl,
    createdAt: book.createdAt,
    categories: activeCategories,
    availableCopiesCount,
    totalCopiesCount: book.copies.length,
  };
}

/**
 * Lists all active categories ordered alphabetically for public catalogue filters
 * and navigation dropdowns.
 */
export async function listActiveCategories(): Promise<
  CatalogueCategorySummary[]
> {
  return prisma.category.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
    orderBy: { name: "asc" },
  });
}

/**
 * Searches non-archived books by title, author, or normalized ISBN, with
 * optional active category filter, "Available now" filter, and sorting.
 */
export async function searchCatalogueBooks(
  filters: CatalogueSearchFilters
): Promise<CatalogueBookItem[]> {
  const trimmedQuery = filters.query?.trim();
  const normalizedIsbn = normalizeIsbn(trimmedQuery);
  const categorySlug = filters.categorySlug?.trim();

  const where: Prisma.BookWhereInput = {
    archivedAt: null,
  };

  if (trimmedQuery) {
    const orConditions: Prisma.BookWhereInput[] = [
      { title: { contains: trimmedQuery, mode: "insensitive" } },
      { author: { contains: trimmedQuery, mode: "insensitive" } },
    ];
    if (normalizedIsbn && /\d/.test(normalizedIsbn)) {
      orConditions.push({
        isbn: { contains: normalizedIsbn, mode: "insensitive" },
      });
    }
    where.OR = orConditions;
  }

  if (categorySlug) {
    where.categories = {
      some: {
        category: {
          slug: categorySlug,
          isActive: true,
        },
      },
    };
  }

  if (filters.availableOnly) {
    where.copies = {
      some: {
        status: "AVAILABLE",
      },
    };
  }

  const orderBy: Prisma.BookOrderByWithRelationInput =
    filters.sort === "title" ? { title: "asc" } : { createdAt: "desc" };

  const books = await prisma.book.findMany({
    where,
    orderBy,
    take: filters.limit,
    include: BOOK_PUBLIC_INCLUDE,
  });

  return books.map(mapBookToCatalogueItem);
}

/**
 * Fetches a single non-archived book by ID with metadata, active categories,
 * and live AVAILABLE BookCopy count.
 */
export async function getBookDetailById(
  bookId: string
): Promise<CatalogueBookDetail | null> {
  const book = await prisma.book.findFirst({
    where: {
      id: bookId,
      archivedAt: null,
    },
    include: BOOK_PUBLIC_INCLUDE,
  });

  if (!book) {
    return null;
  }

  return {
    ...mapBookToCatalogueItem(book),
    language: book.language,
    publisher: book.publisher,
    publicationYear: book.publicationYear,
    description: book.description,
  };
}
