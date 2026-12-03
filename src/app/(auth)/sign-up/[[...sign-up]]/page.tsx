import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { isClerkConfigured } from "@/shared/auth/clerk-config";

export default function SignUpPage() {
  if (!isClerkConfigured()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-blush)] p-6">
        <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-white p-8 text-center shadow-xs">
          <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
            Create Account
          </h1>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Clerk authentication keys are not configured yet. Configure your{" "}
            <code className="text-xs">.env</code> file to enable sign-up.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-[var(--accent-terracotta)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta-hover)]"
          >
            Back to Public Catalogue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-blush)] p-6">
      <SignUp />
    </main>
  );
}
