import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  searchCatalogueBooks,
  getBookDetailById,
} from "../services/catalogueService";

const mockBookFindMany = vi.fn();
const mockBookFindFirst = vi.fn();

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    book: {
      findMany: (...args: unknown[]) => mockBookFindMany(...args),
      findFirst: (...args: unknown[]) => mockBookFindFirst(...args),
    },
  },
}));

describe("catalogueService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("searches by title, author, or normalized ISBN and derives availableCopiesCount from AVAILABLE copies", async () => {
    mockBookFindMany.mockResolvedValue([
      {
        id: "book_1",
        title: "The Left Hand of Darkness",
        author: "Ursula K. Le Guin",
        isbn: "9780441478125",
        publisher: "Ace",
        publicationYear: 1969,
        description: "Classic sci-fi.",
        shelfLocation: "Rack A-2",
        coverImageUrl: null,
        archivedAt: null,
        createdAt: new Date("2026-01-10T00:00:00Z"),
        categories: [
          { category: { id: "cat_1", name: "Fiction", slug: "fiction", isActive: true } },
          { category: { id: "cat_2", name: "Hidden", slug: "hidden", isActive: false } },
        ],
        copies: [
          { id: "c1", status: "AVAILABLE" },
          { id: "c2", status: "ON_LOAN" },
          { id: "c3", status: "HELD" },
          { id: "c4", status: "AVAILABLE" },
        ],
      },
    ]);

    const results = await searchCatalogueBooks({
      query: "978-0-441-47812-5",
      categorySlug: "fiction",
      availableOnly: true,
      sort: "title",
    });

    expect(mockBookFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          archivedAt: null,
          copies: { some: { status: "AVAILABLE" } },
          categories: {
            some: {
              category: { slug: "fiction", isActive: true },
            },
          },
          OR: expect.arrayContaining([
            { isbn: { contains: "9780441478125", mode: "insensitive" } },
          ]),
        }),
        orderBy: { title: "asc" },
      })
    );

    expect(results).toHaveLength(1);
    expect(results[0].availableCopiesCount).toBe(2);
    expect(results[0].totalCopiesCount).toBe(4);
    expect(results[0].categories).toEqual([
      { id: "cat_1", name: "Fiction", slug: "fiction" },
    ]);
  });

  it("sorts by newest by default", async () => {
    mockBookFindMany.mockResolvedValue([]);
    await searchCatalogueBooks({});

    expect(mockBookFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: "desc" },
      })
    );
  });

  it("returns null from getBookDetailById when book is missing or archived", async () => {
    mockBookFindFirst.mockResolvedValue(null);

    const detail = await getBookDetailById("missing_id");
    expect(detail).toBeNull();
    expect(mockBookFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "missing_id", archivedAt: null },
      })
    );
  });
});
