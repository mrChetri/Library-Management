import { requireUserProfile } from "@/shared/auth/guards";
import { MemberLoansView } from "@/features/loans/components/MemberLoansView";
import { listMemberLoans } from "@/features/loans/services/loanService";

export const dynamic = "force-dynamic";

export default async function MemberLoansPage() {
  const profile = await requireUserProfile();
  const loans = await listMemberLoans(profile.id);
  const nowIso = new Date().toISOString();

  return (
    <MemberLoansView
      nowIso={nowIso}
      loans={loans.map((loan) => ({
        id: loan.id,
        bookId: loan.bookCopy.book.id,
        bookTitle: loan.bookCopy.book.title,
        bookAuthor: loan.bookCopy.book.author,
        shelfLocation: loan.bookCopy.book.shelfLocation,
        copyCode: loan.bookCopy.copyCode,
        issuedAt: loan.issuedAt.toISOString(),
        dueAt: loan.dueAt.toISOString(),
        returnedAt: loan.returnedAt ? loan.returnedAt.toISOString() : null,
        status: loan.status,
        fines: loan.fines,
      }))}
    />
  );
}
