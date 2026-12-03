import { requireUserProfile } from "@/shared/auth/guards";
import { MemberRequestsView } from "@/features/borrowing/components/MemberRequestsView";
import { listMemberBorrowRequests } from "@/features/borrowing/services/borrowingService";
import { getMemberBorrowingSummary } from "@/features/borrowing/services/eligibilityService";

export const dynamic = "force-dynamic";

export default async function MemberRequestsPage() {
  const profile = await requireUserProfile();

  const [summary, requests] = await Promise.all([
    getMemberBorrowingSummary(profile.id),
    listMemberBorrowRequests(profile.id),
  ]);

  return (
    <MemberRequestsView
      summary={summary}
      requests={requests.map((req) => ({
        id: req.id,
        bookId: req.book.id,
        bookTitle: req.book.title,
        bookAuthor: req.book.author,
        shelfLocation: req.book.shelfLocation,
        status: req.status,
        allocatedCopyCode: req.allocatedCopy?.copyCode ?? null,
        holdExpiresAt: req.holdExpiresAt
          ? req.holdExpiresAt.toISOString()
          : null,
        decisionReason: req.decisionReason,
        createdAt: req.createdAt.toISOString(),
      }))}
    />
  );
}
