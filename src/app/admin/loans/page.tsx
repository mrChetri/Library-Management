import { requireStaff } from "@/shared/auth/guards";
import { AdminLoansManager } from "@/features/loans/components/AdminLoansManager";
import {
  listLoansForAdmin,
  listReadyForHandoverRequests,
} from "@/features/loans/services/loanService";

export const dynamic = "force-dynamic";

export default async function AdminLoansPage() {
  await requireStaff();

  const [readyRequests, loans] = await Promise.all([
    listReadyForHandoverRequests(),
    listLoansForAdmin(),
  ]);

  const nowIso = new Date().toISOString();

  return (
    <AdminLoansManager
      nowIso={nowIso}
      readyRequests={readyRequests.map((req) => ({
        id: req.id,
        memberId: req.member.id,
        memberName: req.member.fullName,
        membershipNumber: req.member.membershipNumber,
        bookId: req.book.id,
        bookTitle: req.book.title,
        shelfLocation: req.book.shelfLocation,
        copyCode: req.allocatedCopy?.copyCode ?? null,
        holdExpiresAt: req.holdExpiresAt
          ? req.holdExpiresAt.toISOString()
          : null,
      }))}
      loans={loans.map((loan) => ({
        id: loan.id,
        memberId: loan.member.id,
        memberName: loan.member.fullName,
        membershipNumber: loan.member.membershipNumber,
        bookId: loan.bookCopy.book.id,
        bookTitle: loan.bookCopy.book.title,
        shelfLocation: loan.bookCopy.book.shelfLocation,
        copyCode: loan.bookCopy.copyCode,
        issuedAt: loan.issuedAt.toISOString(),
        dueAt: loan.dueAt.toISOString(),
        returnedAt: loan.returnedAt ? loan.returnedAt.toISOString() : null,
        status: loan.status,
        totalFineAmount: loan.fines.reduce((sum, fine) => sum + fine.amount, 0),
      }))}
    />
  );
}
