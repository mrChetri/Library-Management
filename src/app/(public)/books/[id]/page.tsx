import { notFound } from "next/navigation";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { getCurrentUserProfile } from "@/shared/auth/guards";
import { evaluateBorrowEligibility } from "@/features/borrowing/services/eligibilityService";
import { submitBorrowRequestAction } from "@/features/borrowing/actions/borrowingActions";
import { getBookDetailById } from "@/features/catalogue/services/catalogueService";
import { BookDetailView } from "@/features/catalogue/components/BookDetailView";

export const dynamic = "force-dynamic";

interface BookDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { id } = await params;
  const isClerkEnabled = isClerkConfigured();

  const [book, profile] = await Promise.all([
    getBookDetailById(id),
    isClerkEnabled ? getCurrentUserProfile() : Promise.resolve(null),
  ]);

  if (!book) {
    notFound();
  }

  const eligibility = profile
    ? await evaluateBorrowEligibility(profile.id, book.id)
    : null;

  return (
    <BookDetailView
      book={book}
      isSignedIn={Boolean(profile)}
      membershipStatus={profile?.membershipStatus ?? null}
      eligibility={eligibility}
      onSubmitBorrowRequest={submitBorrowRequestAction}
    />
  );
}
