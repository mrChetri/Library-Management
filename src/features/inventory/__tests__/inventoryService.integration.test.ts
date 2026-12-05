import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/shared/db/prisma";
import { getBookDetailById } from "@/features/catalogue/services/catalogueService";
import {
  addBookCopy,
  createBook,
  updateBook,
} from "../services/inventoryService";
import { createTestStaffUser, resetTestDatabase } from "@/test/dbHelpers";

describe("inventoryService (real Postgres integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("creates a book with language & category, adds a copy, and reads it back via catalogueService", async () => {
    const staff = await createTestStaffUser();
    const category = await prisma.category.create({
      data: { name: "Science Fiction", slug: "sci-fi", isActive: true },
    });

    const createdBook = await createBook(
      {
        title: "The Left Hand of Darkness",
        author: "Ursula K. Le Guin",
        language: "English",
        isbn: "978-0-441-47812-5",
        publisher: "Ace Books",
        publicationYear: 1969,
        description: "Classic sci-fi novel.",
        shelfLocation: "Rack A-2",
        coverImageUrl: "",
        categoryIds: [category.id],
      },
      staff.id,
    );

    const copy = await addBookCopy(
      {
        bookId: createdBook.id,
        barcode: "BC-1001",
        conditionNotes: "Mint",
      },
      staff.id,
    );

    expect(copy.bookId).toBe(createdBook.id);
    expect(copy.status).toBe("AVAILABLE");

    const detail = await getBookDetailById(createdBook.id);
    expect(detail).not.toBeNull();
    expect(detail?.language).toBe("English");
    expect(detail?.isbn).toBe("9780441478125");
    expect(detail?.availableCopiesCount).toBe(1);
    expect(detail?.categories.map((c) => c.slug)).toEqual(["sci-fi"]);
  });

  it("rejects duplicate normalized ISBNs against the real unique constraint", async () => {
    const staff = await createTestStaffUser();

    await createBook(
      {
        title: "Dune",
        author: "Frank Herbert",
        language: "English",
        isbn: "978-0-441-17271-9",
        publisher: "Chilton Books",
        publicationYear: 1965,
        description: "",
        shelfLocation: "Rack A-1",
        coverImageUrl: "",
        categoryIds: [],
      },
      staff.id,
    );

    await expect(
      createBook(
        {
          title: "Dune (Duplicate)",
          author: "Frank Herbert",
          language: "English",
          isbn: "9780441172719",
          publisher: "Ace",
          publicationYear: 1990,
          description: "",
          shelfLocation: "Rack A-1",
          coverImageUrl: "",
          categoryIds: [],
        },
        staff.id,
      ),
    ).rejects.toThrow("A book with this ISBN already exists");
  });

  it("updates a book's language and persists the change in Postgres", async () => {
    const staff = await createTestStaffUser();

    const book = await createBook(
      {
        title: "Cosmos",
        author: "Carl Sagan",
        language: "English",
        isbn: "9780345539434",
        publisher: "Ballantine Books",
        publicationYear: 1980,
        description: "",
        shelfLocation: "Rack C-1",
        coverImageUrl: "",
        categoryIds: [],
      },
      staff.id,
    );

    await updateBook(
      {
        id: book.id,
        title: "Cosmos",
        author: "Carl Sagan",
        language: "Spanish",
        isbn: "9780345539434",
        publisher: "Ballantine Books",
        publicationYear: 1980,
        description: "",
        shelfLocation: "Rack C-1",
        coverImageUrl: "",
        categoryIds: [],
      },
      staff.id,
    );

    const detail = await getBookDetailById(book.id);
    expect(detail?.language).toBe("Spanish");
  });
});
