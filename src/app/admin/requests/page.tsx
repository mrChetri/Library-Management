import { requireStaff } from "@/shared/auth/guards";
import { AdminRequestsTable } from "@/features/borrowing/components/AdminRequestsTable";
import { listStaffBorrowRequests } from "@/features/borrowing/services/borrowingService";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  await requireStaff();
  const requests = await listStaffBorrowRequests();

  return (
    <AdminRequestsTable
      requests={requests.map((req) => ({
        id: req.id,
        memberId: req.member.id,
        memberName: req.member.fullName,
        membershipNumber: req.member.membershipNumber,
        bookId: req.book.id,
        bookTitle: req.book.title,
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
