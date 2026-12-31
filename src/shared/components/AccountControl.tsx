"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { User } from "lucide-react";

interface AccountControlProps {
  isClerkEnabled: boolean;
  isSignedIn: boolean;
}

export function AccountControl({
  isClerkEnabled,
  isSignedIn,
}: AccountControlProps) {
  if (isClerkEnabled && isSignedIn) {
    return (
      <div className="flex items-center">
        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-11 w-11 border border-[var(--border-subtle)]",
            },
          }}
        />
      </div>
    );
  }

  return (
    <Link
      href="/sign-in"
      aria-label="Sign in to library account"
      className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-blush)]"
    >
      <User className="h-4 w-4" aria-hidden="true" />
      <span>Sign In</span>
    </Link>
  );
}
