"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function CatalogueError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <div role="alert" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-blush)] p-6 sm:p-10">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
          Catalogue temporarily unavailable
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          We could not load the catalogue right now. Please try again in a moment.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-[var(--text-primary)] bg-white px-5 py-2 text-sm font-semibold text-[var(--text-primary)]">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
