import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  FlaskConical,
  Landmark,
  CheckCircle2,
  Clock,
  Library,
} from "lucide-react";
import type {
  CatalogueBookItem,
  CatalogueCategorySummary,
} from "../types/catalogueTypes";
import { BookCard } from "./BookCard";
import { BookCover } from "./BookCover";

interface HomeShowcaseProps {
  categories: CatalogueCategorySummary[];
  availableBooks: CatalogueBookItem[];
  newestBooks: CatalogueBookItem[];
  isSignedIn: boolean;
}

const PASTEL_TILE_CLASSES = [
  "bg-[var(--tile-peach)]",
  "bg-[var(--tile-mint)]",
  "bg-[var(--tile-blush)]",
  "bg-[var(--tile-cream)]",
];

const CATEGORY_ICONS = [Feather, Landmark, FlaskConical, Compass];

const BORROWING_STEPS = [
  {
    step: "1",
    title: "Apply for Membership",
    description:
      "Sign in and submit your contact details. Once approved by a librarian, you receive your digital library card.",
    icon: CheckCircle2,
  },
  {
    step: "2",
    title: "Request & 2-Day Hold",
    description:
      "Request any available title. Staff lock a physical copy on the shelf for 2 calendar days for pickup.",
    icon: Clock,
  },
  {
    step: "3",
    title: "Collect & Borrow 14 Days",
    description:
      "Pick up your book at the desk to start a 14-day loan. Up to 3 active loans or approved holds at once.",
    icon: Library,
  },
];

export function HomeShowcase({
  categories,
  availableBooks,
  newestBooks,
  isSignedIn,
}: HomeShowcaseProps) {
  return (
    <div>
      {/* Hero Band */}
      <section className="bg-[var(--bg-blush)]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <h1 className="font-heading text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[var(--text-primary)]">
              A calm place to{" "}
              <span className="text-[var(--accent-terracotta)] underline decoration-[3px] underline-offset-[6px]">
                discover
              </span>{" "}
              and borrow your next great read.
            </h1>
            <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-[var(--text-secondary)]">
              Browse live shelf availability across every physical copy in our
              collection, reserve titles for desk pickup, and track your active
              loans in one place.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/catalogue"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-terracotta-hover)]"
              >
                <span>Browse Catalogue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={isSignedIn ? "/member" : "/sign-up?redirect_url=%2Fmember"}
                className="inline-flex items-center rounded-full border border-[var(--text-primary)] bg-white px-6 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush-strong)]"
              >
                Apply for Membership
              </Link>
            </div>
          </div>

          {/* Framed Showcase */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--bg-blush-strong)] bg-[var(--bg-blush-strong)]/60 p-5 shadow-xs">
              {availableBooks.length >= 2 ? (
                <div className="grid grid-cols-2 gap-4">
                  {availableBooks.slice(0, 2).map((book, index) => (
                    <Link
                      key={book.id}
                      href={`/books/${book.id}`}
                      className={`group block rounded-xl bg-white p-2.5 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                        index === 1 ? "mt-4" : ""
                      }`}
                    >
                      <BookCover
                        title={book.title}
                        author={book.author}
                        coverImageUrl={book.coverImageUrl}
                        categoryLabel={book.categories[0]?.name}
                        variant="card"
                      />
                      <p className="font-heading mt-2.5 line-clamp-1 text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-terracotta)]">
                        {book.title}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-[var(--text-muted)]">
                        {book.author}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex aspect-[2/3] flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs">
                    <span className="inline-flex w-fit rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-success-text)]">
                      Available
                    </span>
                    <div>
                      <BookOpen
                        className="mb-3 h-7 w-7 text-[var(--accent-terracotta)]"
                        aria-hidden="true"
                      />
                      <p className="font-heading text-sm font-bold text-[var(--text-primary)]">
                        Live Copy Tracking
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Every physical copy tracked individually
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex aspect-[2/3] flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--text-primary)] p-4 text-white shadow-xs">
                    <span className="inline-flex w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white">
                      14-Day Loan
                    </span>
                    <div>
                      <p className="font-heading text-sm font-bold">
                        2-Day Pickup Hold
                      </p>
                      <p className="mt-1 text-xs text-slate-300">
                        Approved requests hold a copy on the shelf for 2 days.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section
        id="featured-categories"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-[1.75rem] font-bold text-[var(--text-primary)]">
            Featured Categories
          </h2>
          <Link
            href="/catalogue"
            className="inline-flex items-center gap-1 shrink-0 text-sm font-semibold text-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta-hover)]"
          >
            <span>Browse All</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, 4).map((category, index) => {
            const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length];
            const tileBackgroundClass =
              PASTEL_TILE_CLASSES[index % PASTEL_TILE_CLASSES.length];
            return (
              <Link
                key={category.id}
                href={`/catalogue?category=${category.slug}`}
                className="group rounded-xl border border-[var(--border-subtle)] bg-white p-5 transition-shadow hover:shadow-sm"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${tileBackgroundClass} text-[var(--text-primary)]`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading mt-4 text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-terracotta)]">
                  {category.name}
                </h3>
                {category.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                    {category.description}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Available Now Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-[1.75rem] font-bold text-[var(--text-primary)]">
            Available Now
          </h2>
          <Link
            href="/catalogue?available=true"
            className="inline-flex items-center gap-1 shrink-0 text-sm font-semibold text-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta-hover)]"
          >
            <span>Browse All</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {availableBooks.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            No books are currently available on the shelf.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 min-[375px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {availableBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </section>

      {/* Newest Arrivals Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-[1.75rem] font-bold text-[var(--text-primary)]">
            Newest Arrivals
          </h2>
          <Link
            href="/catalogue?sort=newest"
            className="inline-flex items-center gap-1 shrink-0 text-sm font-semibold text-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta-hover)]"
          >
            <span>Browse All</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {newestBooks.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            No titles have been added to the catalogue yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 min-[375px]:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {newestBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </section>

      {/* How Borrowing Works */}
      <section id="how-borrowing-works" className="bg-[var(--bg-blush)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="font-heading text-[1.75rem] font-bold text-[var(--text-primary)]">
            How Borrowing Works
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {BORROWING_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[var(--border-subtle)] bg-white p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-terracotta)] text-sm font-bold text-white tabular-nums">
                      {item.step}
                    </span>
                    <Icon
                      className="h-5 w-5 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-heading mt-4 text-base font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
