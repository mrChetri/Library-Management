import Link from "next/link";
import { Search } from "lucide-react";
import type {
  CatalogueBookItem,
  CatalogueCategorySummary,
  CatalogueSortOption,
} from "../types/catalogueTypes";
import { BookCard } from "./BookCard";

interface CatalogueExplorerProps {
  books: CatalogueBookItem[];
  categories: CatalogueCategorySummary[];
  initialQuery: string;
  initialCategorySlug: string;
  initialAvailableOnly: boolean;
  initialSort: CatalogueSortOption;
}

export function CatalogueExplorer({
  books,
  categories,
  initialQuery,
  initialCategorySlug,
  initialAvailableOnly,
  initialSort,
}: CatalogueExplorerProps) {
  const hasActiveFilters =
    Boolean(initialQuery || initialCategorySlug) ||
    initialAvailableOnly ||
    initialSort !== "newest";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[var(--text-primary)]">
            Library Catalogue
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Search by title, author, or ISBN and check live physical copy
            availability.
          </p>
        </div>
        <p className="text-sm font-medium tabular-nums text-[var(--text-muted)]">
          {books.length} {books.length === 1 ? "title" : "titles"} found
        </p>
      </div>

      {/* Filter & Sort Controls */}
      <form
        action="/catalogue"
        method="get"
        className="mt-6 grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-blush)]/60 p-4 sm:grid-cols-2 xl:grid-cols-12"
      >
        <div className="sm:col-span-2 xl:col-span-4">
          <label htmlFor="catalogue-query" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Search by title, author, or ISBN
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="catalogue-query"
              name="q"
              type="search"
              defaultValue={initialQuery}
              placeholder="Search title, author, or ISBN..."
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-white py-2 pr-3 pl-10 text-base sm:text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
            />
          </div>
        </div>

        <div className="xl:col-span-3">
          <label htmlFor="catalogue-category" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Filter by category
          </label>
          <select
            id="catalogue-category"
            name="category"
            defaultValue={initialCategorySlug}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-base sm:text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="catalogue-sort" className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Sort order
          </label>
          <select
            id="catalogue-sort"
            name="sort"
            defaultValue={initialSort}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-base sm:text-sm text-[var(--text-primary)] focus:border-[var(--border-navy)] focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 self-end sm:col-span-2 xl:col-span-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <input
              type="checkbox"
              name="available"
              value="true"
              defaultChecked={initialAvailableOnly}
              className="h-4 w-4 rounded border-[var(--border-subtle)] accent-[var(--accent-terracotta)]"
            />
            <span>Available now</span>
          </label>
          <button
            type="submit"
            className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-terracotta)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
          >
            Apply
          </button>
        </div>
        {hasActiveFilters && books.length > 0 && (
          <div className="sm:col-span-2 xl:col-span-12">
            <Link
              href="/catalogue"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--accent-terracotta)] underline underline-offset-4"
            >
              Reset Filters
            </Link>
          </div>
        )}
      </form>

      {/* Results Grid */}
      {books.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[var(--border-subtle)] bg-white p-10 text-center">
          <h2 className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            No matching books found
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Try clearing your filters or searching by a different title, author,
            or ISBN.
          </p>
          <Link
            href="/catalogue"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--text-primary)] px-5 py-2 text-sm font-semibold text-white"
          >
            Reset Filters
          </Link>
        </div>
      ) : (
        <section aria-labelledby="catalogue-results" className="mt-8">
          <h2 id="catalogue-results" className="sr-only">Catalogue Results</h2>
          <div className="grid gap-3 min-[375px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
