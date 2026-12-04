import Link from "next/link";
import type { MembershipStatus } from "@prisma/client";
import { ArrowLeft, MapPin } from "lucide-react";
import type { BorrowEligibilityResult } from "@/shared/types/borrowing";
import type { CatalogueBookDetail } from "../types/catalogueTypes";
import { BookCover } from "./BookCover";
import { RequestBorrowPrompt } from "./RequestBorrowPrompt";

interface BookDetailViewProps {
  book: CatalogueBookDetail;
  isSignedIn: boolean;
  membershipStatus?: MembershipStatus | null;
  eligibility?: BorrowEligibilityResult | null;
  onSubmitBorrowRequest?: (
    input: { bookId: string }
  ) => Promise<{ ok: true; data?: unknown } | { ok: false; error: string }>;
}

export function BookDetailView({
  book,
  isSignedIn,
  membershipStatus,
  eligibility,
  onSubmitBorrowRequest,
}: BookDetailViewProps) {
  const isAvailable = book.availableCopiesCount > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        href="/catalogue"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Catalogue</span>
      </Link>

      <div className="mt-6 grid gap-8 rounded-2xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <BookCover
            title={book.title}
            author={book.author}
            coverImageUrl={book.coverImageUrl}
            variant="detail"
          />
        </div>

        <div className="md:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                isAvailable
                  ? "inline-flex rounded-full bg-[var(--status-success-bg)] px-3 py-1 text-xs font-semibold tabular-nums text-[var(--status-success-text)]"
                  : "inline-flex rounded-full bg-[var(--status-neutral-bg)] px-3 py-1 text-xs font-semibold text-[var(--status-neutral-text)]"
              }
            >
              {isAvailable
                ? `Available (${book.availableCopiesCount} ${
                    book.availableCopiesCount === 1 ? "copy" : "copies"
                  })`
                : "Currently Unavailable"}
            </span>
            {book.categories.map((category) => (
              <Link
                key={category.id}
                href={`/catalogue?category=${category.slug}`}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-blush)]/60 px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
              >
                {category.name}
              </Link>
            ))}
          </div>

          <h1 className="font-heading mt-4 text-3xl font-bold text-[var(--text-primary)]">
            {book.title}
          </h1>
          <p className="mt-1.5 text-lg text-[var(--text-secondary)]">
            by {book.author}
          </p>

          {book.description && (
            <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)]">
              {book.description}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Shelf Location
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <MapPin
                  className="h-3.5 w-3.5 text-[var(--accent-terracotta)]"
                  aria-hidden="true"
                />
                <span>{book.shelfLocation}</span>
              </dd>
            </div>
            {book.isbn && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  ISBN
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {book.isbn}
                </dd>
              </div>
            )}
            {book.language && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Language
                </dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">
                  {book.language}
                </dd>
              </div>
            )}
            {book.publisher && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Publisher
                </dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">
                  {book.publisher}
                  {book.publicationYear ? ` (${book.publicationYear})` : ""}
                </dd>
              </div>
            )}
          </dl>

          <RequestBorrowPrompt
            bookId={book.id}
            bookTitle={book.title}
            availableCopiesCount={book.availableCopiesCount}
            isSignedIn={isSignedIn}
            membershipStatus={membershipStatus}
            eligibility={eligibility}
            onSubmitBorrowRequest={onSubmitBorrowRequest}
          />
        </div>
      </div>
    </div>
  );
}
