import Link from "next/link";
import {
  Bell,
  BookOpen,
  ChevronDown,
  Clock,
  MapPin,
  Search,
} from "lucide-react";
import type { UserRole } from "@prisma/client";
import { AccountControl } from "./AccountControl";

export interface PublicShellCategory {
  id: string;
  name: string;
  slug: string;
}

interface PublicShellProps {
  children: React.ReactNode;
  isClerkEnabled: boolean;
  isSignedIn: boolean;
  userRole?: UserRole | null;
  categories?: PublicShellCategory[];
  unreadNotificationsCount?: number;
}

export function PublicShell({
  children,
  isClerkEnabled,
  isSignedIn,
  userRole,
  categories = [],
  unreadNotificationsCount = 0,
}: PublicShellProps) {
  const isStaff = userRole === "LIBRARIAN" || userRole === "SUPER_ADMIN";
  const memberPortalHref = isSignedIn
    ? "/member"
    : "/sign-in?redirect_url=%2Fmember";
  const portalHref = isStaff ? "/admin" : memberPortalHref;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-semibold text-[var(--text-primary)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>
      {/* Top Utility Strip */}
      <div className="bg-[var(--accent-terracotta)] text-white">
        <div className="mx-auto flex min-h-9 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs font-medium sm:px-6">
          <p className="tracking-wide">
            Free Borrowing for Members • 2-Day Hold Window • 14-Day Loans
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="#library-hours"
              className="inline-flex items-center gap-1 hover:underline underline-offset-4"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Library Hours</span>
            </Link>
            <Link
              href={portalHref}
              className="hover:underline underline-offset-4"
            >
              {isStaff ? "Staff Console" : "Member Portal"}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="border-b border-[var(--border-subtle)] bg-white">
        <div className="mx-auto flex min-h-[76px] max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[var(--text-primary)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-blush)] text-[var(--accent-terracotta)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="font-heading block text-lg font-bold tracking-tight">
                Civic Reading Room
              </span>
              <span className="block text-xs text-[var(--text-muted)]">
                Public Lending Library
              </span>
            </div>
          </Link>

          {/* Pill Search Bar */}
          <form
            action="/catalogue"
            method="get"
            role="search"
            className="order-3 flex w-full min-w-0 items-center rounded-full border border-[var(--border-subtle)] bg-white p-1 shadow-sm focus-within:border-[var(--border-navy)] md:order-2 md:w-auto md:flex-1 md:max-w-xl"
          >
            <label htmlFor="header-category" className="sr-only">
              Category
            </label>
            <select
              id="header-category"
              name="category"
              defaultValue=""
              className="hidden min-h-11 max-w-40 cursor-pointer rounded-l-full bg-transparent py-1.5 pl-3.5 pr-2 text-sm font-medium text-[var(--text-primary)] focus:outline-none sm:block"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
            <span
              className="hidden h-5 w-px bg-[var(--border-subtle)] sm:block"
              aria-hidden="true"
            />
            <label htmlFor="header-search" className="sr-only">
              Search books by title, author, or ISBN
            </label>
            <input
              id="header-search"
              name="q"
              type="search"
              placeholder="Search by title, author, or ISBN..."
              className="min-h-11 min-w-0 flex-1 bg-transparent px-3.5 py-1.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search catalogue"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-terracotta)] text-white transition-colors hover:bg-[var(--accent-terracotta-hover)]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {/* Account & Notifications */}
          <div className="order-2 flex items-center gap-2.5 md:order-3">
            {isSignedIn && (
              <Link
                href="/member/notifications"
                aria-label={
                  unreadNotificationsCount > 0
                    ? `Notifications (${unreadNotificationsCount} unread)`
                    : "Notifications"
                }
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-blush)]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationsCount > 0 && (
                  <span className="tabular-nums absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-terracotta)] px-1 text-[10px] font-bold leading-none text-white">
                    {unreadNotificationsCount > 99
                      ? "99+"
                      : unreadNotificationsCount}
                  </span>
                )}
              </Link>
            )}
            <AccountControl
              isClerkEnabled={isClerkEnabled}
              isSignedIn={isSignedIn}
            />
          </div>
        </div>

        {/* Secondary Navigation Bar */}
        <nav
          aria-label="Primary catalogue navigation"
          className="bg-[var(--bg-rose-bar)] text-white"
        >
          <div className="mx-auto flex min-h-12 max-w-7xl flex-wrap items-center gap-2 px-4 sm:gap-6 sm:px-6">
            <details className="relative">
              <summary className="inline-flex h-12 cursor-pointer list-none items-center gap-2 bg-[var(--text-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1d303c]">
                <span>Categories</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </summary>
              <div className="absolute left-0 z-30 mt-0 w-56 rounded-b-xl border border-[var(--border-subtle)] bg-white py-1.5 text-[var(--text-primary)] shadow-lg">
                <Link
                  href="/catalogue"
                  className="block px-4 py-2 text-sm font-medium hover:bg-[var(--bg-blush)]"
                >
                  All Categories
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/catalogue?category=${category.slug}`}
                    className="block px-4 py-2 text-sm hover:bg-[var(--bg-blush)]"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </details>
            <div className="flex flex-wrap items-center gap-2 sm:gap-5 py-1 text-sm font-medium">
              <Link
                href="/catalogue"
                className="inline-flex min-h-11 items-center px-1 hover:underline underline-offset-4"
              >
                Catalogue
              </Link>
              <Link
                href="/catalogue?available=true"
                className="inline-flex min-h-11 items-center px-1 hover:underline underline-offset-4"
              >
                Available Now
              </Link>
              <Link
                href="/#how-borrowing-works"
                className="inline-flex min-h-11 items-center px-1 hover:underline underline-offset-4"
              >
                How Borrowing Works
              </Link>
              <Link
                href={portalHref}
                className="inline-flex min-h-11 items-center px-1 hover:underline underline-offset-4"
              >
                {isStaff ? "Staff Console" : "Member Portal"}
              </Link>
            </div>
          </div>
        </nav>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>

      {/* Slate Navy Footer */}
      <footer
        id="library-hours"
        className="bg-[var(--text-primary)] text-white"
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen
                className="h-5 w-5 text-[var(--accent-terracotta)]"
                aria-hidden="true"
              />
              <span className="font-heading text-lg font-bold">
                Civic Reading Room
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              A calm public lending library for community reading, verified
              physical copy tracking, and transparent borrowing.
            </p>
          </div>

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-200">
              Location & Hours
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>14 Heritage Lane, Reading District</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tue – Sun: 9:30 AM – 6:30 PM (Closed Mondays)</span>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-slate-200">
              Quick Links
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/catalogue" className="hover:text-white">
                  Browse Catalogue
                </Link>
              </li>
              <li>
                <Link href={memberPortalHref} className="hover:text-white">
                  Member Portal
                </Link>
              </li>
              {isStaff && (
                <li>
                  <Link href="/admin" className="hover:text-white">
                    Staff Console
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
          Civic Reading Room • Public Library Management System
        </div>
      </footer>
    </div>
  );
}
