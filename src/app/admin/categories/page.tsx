import Link from "next/link";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";
import { CategoriesManager } from "@/features/categories/components/CategoriesManager";
import { listAllCategoriesForAdmin } from "@/features/categories/services/categoryService";

export default async function AdminCategoriesPage() {
  try {
    await requireSuperAdmin();
  } catch (error) {
    if (error instanceof AuthError) {
      return (
        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-6">
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Super Admin Access Required
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Only a Super Admin can create, edit, activate, or deactivate library
            categories.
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

  const categories = await listAllCategoriesForAdmin();

  return (
    <CategoriesManager
      initialCategories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        isActive: category.isActive,
        bookCount: category._count.books,
      }))}
    />
  );
}
