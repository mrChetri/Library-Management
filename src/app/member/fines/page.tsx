import { requireUserProfile } from "@/shared/auth/guards";
import { MemberFinesView } from "@/features/fines/components/MemberFinesView";
import { listMemberFines } from "@/features/fines/services/fineService";

export const dynamic = "force-dynamic";

export default async function MemberFinesPage() {
  const profile = await requireUserProfile();
  const fines = await listMemberFines(profile.id);

  return (
    <MemberFinesView
      fines={fines.map((fine) => ({
        id: fine.id,
        loanId: fine.loanId,
        bookId: fine.loan.bookCopy.book.id,
        bookTitle: fine.loan.bookCopy.book.title,
        copyCode: fine.loan.bookCopy.copyCode,
        type: fine.type,
        amount: fine.amount,
        overdueDays: fine.overdueDays,
        reason: fine.reason,
        status: fine.status,
        waiveReason: fine.waiveReason,
        waivedAt: fine.waivedAt ? fine.waivedAt.toISOString() : null,
        waivedByName: fine.waivedBy?.fullName ?? null,
        createdAt: fine.createdAt.toISOString(),
        payment: fine.payment
          ? {
              id: fine.payment.id,
              amount: fine.payment.amount,
              paymentMethod: fine.payment.paymentMethod,
              reference: fine.payment.reference,
              notes: fine.payment.notes,
              paidAt: fine.payment.paidAt.toISOString(),
              receivedByName: fine.payment.receivedBy.fullName,
            }
          : null,
      }))}
    />
  );
}
