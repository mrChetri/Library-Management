import Link from "next/link";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import { InventoryManager } from "@/features/inventory/components/InventoryManager";
import {
  listBooksForAdmin,
  listCategoriesForInventory,
} from "@/features/inventory/services/inventoryService";

export default async function AdminBooksPage() {
  try {
    await requireStaff();
  } catch (error) {
    if (error instanceof AuthError) {
      return (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Staff Access Required
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Only a Librarian or Super Admin can manage books and physical copies.
          </p>
          <Link
            href="/admin"
            className="mt-4 inline-flex rounded-lg bg-[var(--text-primary)] px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Staff Console
          </Link>
        </section>
      );
    }
    throw error;
  }

  const [books, categories] = await Promise.all([
    listBooksForAdmin({ includeArchived: true }),
    listCategoriesForInventory(),
  ]);

  return (
    <InventoryManager
      categories={categories}
      initialBooks={books.map((book) => ({
        id: book.id,
        title: book.title,
        author: book.author,
        language: book.language,
        isbn: book.isbn,
        publisher: book.publisher,
        publicationYear: book.publicationYear,
        description: book.description,
        shelfLocation: book.shelfLocation,
        coverImageUrl: book.coverImageUrl,
        archivedAt: book.archivedAt ? book.archivedAt.toISOString() : null,
        categories: book.categories.map((entry) => ({
          id: entry.category.id,
          name: entry.category.name,
        })),
        copies: book.copies.map((copy) => ({
          id: copy.id,
          copyCode: copy.copyCode,
          barcode: copy.barcode,
          conditionNotes: copy.conditionNotes,
          status: copy.status,
        })),
      }))}
    />
  );
}
