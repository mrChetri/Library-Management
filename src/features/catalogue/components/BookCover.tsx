"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";

interface BookCoverProps {
  title: string;
  author: string;
  coverImageUrl: string | null;
  categoryLabel?: string;
  variant?: "card" | "detail";
}

export function BookCover({
  title,
  author,
  coverImageUrl,
  categoryLabel,
  variant = "card",
}: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (coverImageUrl && failedUrl !== coverImageUrl) {
    return (
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-[var(--bg-blush-strong)] bg-[var(--bg-blush)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImageUrl}
          alt={`Cover of ${title}`}
          loading={variant === "card" ? "lazy" : "eager"}
          decoding="async"
          onError={() => setFailedUrl(coverImageUrl)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={
        variant === "detail"
          ? "flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-xl border border-[var(--bg-blush-strong)] bg-gradient-to-br from-[var(--bg-blush)] to-[var(--bg-blush-strong)] p-6"
          : "flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-lg border border-[var(--bg-blush-strong)] bg-gradient-to-br from-[var(--bg-blush)] to-[var(--bg-blush-strong)] p-4"
      }
    >
      <div className="flex items-center justify-between">
        {categoryLabel ? (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-terracotta)]">
            {categoryLabel}
          </span>
        ) : (
          <span />
        )}
        <BookOpen
          className={
            variant === "detail"
              ? "h-6 w-6 text-[var(--accent-terracotta)]"
              : "h-4 w-4 text-[var(--text-primary)]/70"
          }
          aria-hidden="true"
        />
      </div>
      <div>
        <p
          className={
            variant === "detail"
              ? "font-heading text-xl font-bold leading-snug text-[var(--text-primary)]"
              : "font-heading line-clamp-3 text-base font-bold leading-snug text-[var(--text-primary)]"
          }
        >
          {title}
        </p>
        <p
          className={
            variant === "detail"
              ? "mt-2 text-sm font-medium text-[var(--text-secondary)]"
              : "mt-1.5 line-clamp-1 text-xs font-medium text-[var(--text-secondary)]"
          }
        >
          {author}
        </p>
      </div>
    </div>
  );
}
