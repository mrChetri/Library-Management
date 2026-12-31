import Link from "next/link";
import type { CatalogueBookItem } from "../types/catalogueTypes";
import { BookCover } from "./BookCover";

interface BookCardProps {
  book: CatalogueBookItem;
}

export function BookCard({ book }: BookCardProps) {
  const isAvailable = book.availableCopiesCount > 0;
  const primaryCategory = book.categories[0]?.name ?? "General";

  return (
    <Link
      href={`/books/${book.id}`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white p-2.5 transition-shadow hover:shadow-md sm:p-3.5"
    >
      <BookCover
        title={book.title}
        author={book.author}
        coverImageUrl={book.coverImageUrl}
        categoryLabel={primaryCategory}
        variant="card"
      />

      {/* Metadata */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-2 sm:mt-3.5">
        <div>
          <span
            className={
              isAvailable
                ? "inline-flex rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--status-success-text)]"
                : "inline-flex rounded-full bg-[var(--status-neutral-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-neutral-text)]"
            }
          >
            {isAvailable
              ? `Available (${book.availableCopiesCount})`
              : "Unavailable"}
          </span>

          <h3 className="font-heading mt-2 line-clamp-2 text-sm sm:text-base font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-terracotta)]">
            {book.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-sm text-[var(--text-secondary)]">
            {book.author}
          </p>
        </div>

        <p className="text-xs font-medium text-[var(--text-muted)]">
          {primaryCategory} • {book.shelfLocation}
        </p>
      </div>
    </Link>
  );
}
