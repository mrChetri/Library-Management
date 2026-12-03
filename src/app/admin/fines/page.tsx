import { requireStaff } from "@/shared/auth/guards";
import { AdminFinesManager } from "@/features/fines/components/AdminFinesManager";
import { listFinesForAdmin } from "@/features/fines/services/fineService";

export const dynamic = "force-dynamic";

export default async function AdminFinesPage() {
  const staff = await requireStaff();
  const fines = await listFinesForAdmin();

  return (
    <AdminFinesManager
      isSuperAdmin={staff.role === "SUPER_ADMIN"}
      fines={fines.map((fine) => ({
        id: fine.id,
        memberId: fine.member.id,
        memberName: fine.member.fullName,
        memberEmail: fine.member.email,
        membershipNumber: fine.member.membershipNumber,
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
