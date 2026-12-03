import { PrismaClient } from "@prisma/client";
import { bootstrapLibraryFoundation } from "../src/features/settings/services/bootstrap";

const prisma = new PrismaClient();

const SEED_CATEGORIES = [
  {
    name: "Literary Fiction",
    slug: "fiction",
    description: "Novels, short stories, and contemporary classics.",
  },
  {
    name: "World History",
    slug: "history",
    description: "Archives, civilizations, and historical essays.",
  },
  {
    name: "Natural Science",
    slug: "science",
    description: "Physics, ecology, astronomy, and discovery.",
  },
  {
    name: "Biography & Memoir",
    slug: "biography",
    description: "Lives, letters, and personal craft.",
  },
];

const SEED_BOOKS = [
  {
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    isbn: "9780441478125",
    publisher: "Ace Books",
    publicationYear: 1969,
    description:
      "A lone human emissary is sent to Winter, an icy alien world where inhabitants have no fixed gender.",
    shelfLocation: "Rack A-2",
    categorySlugs: ["fiction"],
    copies: [
      { copyCode: "LHD-001", status: "AVAILABLE" as const },
      { copyCode: "LHD-002", status: "ON_LOAN" as const },
      { copyCode: "LHD-003", status: "AVAILABLE" as const },
    ],
  },
  {
    title: "The Dawn of Everything",
    author: "David Graeber & David Wengrow",
    isbn: "9780374157357",
    publisher: "Farrar, Straus and Giroux",
    publicationYear: 2021,
    description:
      "A sweeping re-examination of human history, social organization, and early cities.",
    shelfLocation: "Rack B-1",
    categorySlugs: ["history", "science"],
    copies: [
      { copyCode: "DOE-001", status: "AVAILABLE" as const },
      { copyCode: "DOE-002", status: "HELD" as const },
    ],
  },
  {
    title: "Braiding Sweetgrass",
    author: "Robin Wall Kimmerer",
    isbn: "9781571313560",
    publisher: "Milkweed Editions",
    publicationYear: 2013,
    description:
      "Indigenous wisdom, scientific knowledge, and the teachings of plants.",
    shelfLocation: "Rack C-4",
    categorySlugs: ["science", "biography"],
    copies: [
      { copyCode: "BSG-001", status: "AVAILABLE" as const },
      { copyCode: "BSG-002", status: "AVAILABLE" as const },
    ],
  },
  {
    title: "Pachinko",
    author: "Min Jin Lee",
    isbn: "9781455563920",
    publisher: "Grand Central Publishing",
    publicationYear: 2017,
    description:
      "An epic family saga following four generations of an immigrant Korean family in Japan.",
    shelfLocation: "Rack A-5",
    categorySlugs: ["fiction", "history"],
    copies: [{ copyCode: "PCH-001", status: "ON_LOAN" as const }],
  },
  {
    title: "The Warmth of Other Suns",
    author: "Isabel Wilkerson",
    isbn: "9780679763888",
    publisher: "Vintage",
    publicationYear: 2010,
    description:
      "The epic story of America's Great Migration told through three unforgettable journeys.",
    shelfLocation: "Rack B-3",
    categorySlugs: ["history", "biography"],
    copies: [
      { copyCode: "WOS-001", status: "AVAILABLE" as const },
      { copyCode: "WOS-002", status: "MAINTENANCE" as const },
    ],
  },
  {
    title: "Cosmos",
    author: "Carl Sagan",
    isbn: "9780345539434",
    publisher: "Ballantine Books",
    publicationYear: 1980,
    description:
      "An exploration of cosmic evolution, science, and humanity's place in the universe.",
    shelfLocation: "Rack C-1",
    categorySlugs: ["science"],
    copies: [{ copyCode: "COS-001", status: "AVAILABLE" as const }],
  },
];

async function seedSampleCatalogue() {
  const categoryMap = new Map<string, string>();

  for (const cat of SEED_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, saved.id);
  }

  for (const item of SEED_BOOKS) {
    const book = await prisma.book.upsert({
      where: { isbn: item.isbn },
      update: {
        title: item.title,
        author: item.author,
        publisher: item.publisher,
        publicationYear: item.publicationYear,
        description: item.description,
        shelfLocation: item.shelfLocation,
        coverImageUrl: `https://covers.openlibrary.org/b/isbn/${item.isbn}-L.jpg`,
      },
      create: {
        title: item.title,
        author: item.author,
        isbn: item.isbn,
        publisher: item.publisher,
        publicationYear: item.publicationYear,
        description: item.description,
        shelfLocation: item.shelfLocation,
        coverImageUrl: `https://covers.openlibrary.org/b/isbn/${item.isbn}-L.jpg`,
      },
    });

    for (const slug of item.categorySlugs) {
      const categoryId = categoryMap.get(slug);
      if (categoryId) {
        await prisma.bookCategory.upsert({
          where: { bookId_categoryId: { bookId: book.id, categoryId } },
          update: {},
          create: { bookId: book.id, categoryId },
        });
      }
    }

    for (const copy of item.copies) {
      await prisma.bookCopy.upsert({
        where: { copyCode: copy.copyCode },
        update: {},
        create: {
          bookId: book.id,
          copyCode: copy.copyCode,
          status: copy.status,
        },
      });
    }
  }
}

async function main() {
  await bootstrapLibraryFoundation(
    prisma,
    process.env.INITIAL_SUPER_ADMIN_CLERK_ID
  );
  await seedSampleCatalogue();
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
