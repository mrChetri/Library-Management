import type { BookCopyStatus, FineStatus } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export interface RecentOverdueLoanRow {
  id: string;
  dueAt: Date;
  status: string;
  member: {
    id: string;
    fullName: string | null;
    email: string | null;
    membershipNumber: string | null;
  };
  bookCopy: {
    copyCode: string;
    book: {
      title: string;
      author: string;
    };
  };
}

export interface FineStatusSummary {
  totalAmount: number;
  count: number;
}

export interface OperationalReports {
  activeLoansCount: number;
  overdueLoansCount: number;
  pendingBorrowRequestsCount: number;
  pendingApplicationsCount: number;
  copyStatusBreakdown: Record<BookCopyStatus, number>;
  fineSummary: Record<FineStatus, FineStatusSummary>;
  recentOverdueLoans: RecentOverdueLoanRow[];
}

const ALL_COPY_STATUSES: BookCopyStatus[] = [
  "AVAILABLE",
  "HELD",
  "ON_LOAN",
  "MAINTENANCE",
  "LOST",
  "WITHDRAWN",
];

/**
 * Aggregates operational counts, BookCopy status distribution, Fine totals,
 * and recent overdue loans for the /admin dashboard.
 */
export async function getOperationalReports(
  now: Date = new Date()
): Promise<OperationalReports> {
  const overdueFilter = {
    OR: [
      { status: "OVERDUE" as const },
      { status: "ACTIVE" as const, dueAt: { lt: now } },
    ],
  };

  const [
    activeLoansCount,
    overdueLoansCount,
    pendingBorrowRequestsCount,
    pendingApplicationsCount,
    copyGroups,
    fineGroups,
    recentOverdueLoans,
  ] = await Promise.all([
    prisma.loan.count({
      where: {
        status: "ACTIVE",
        dueAt: { gte: now },
      },
    }),
    prisma.loan.count({
      where: overdueFilter,
    }),
    prisma.borrowRequest.count({
      where: { status: "PENDING" },
    }),
    prisma.userProfile.count({
      where: {
        membershipStatus: "PENDING",
        archivedAt: null,
      },
    }),
    prisma.bookCopy.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.fine.groupBy({
      by: ["status"],
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.loan.findMany({
      where: overdueFilter,
      orderBy: { dueAt: "asc" },
      take: 10,
      select: {
        id: true,
        dueAt: true,
        status: true,
        member: {
          select: {
            id: true,
            fullName: true,
            email: true,
            membershipNumber: true,
          },
        },
        bookCopy: {
          select: {
            copyCode: true,
            book: {
              select: {
                title: true,
                author: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const copyStatusBreakdown = ALL_COPY_STATUSES.reduce(
    (acc, status) => {
      acc[status] = 0;
      return acc;
    },
    {} as Record<BookCopyStatus, number>
  );

  for (const group of copyGroups) {
    copyStatusBreakdown[group.status] = group._count._all;
  }

  const fineSummary: Record<FineStatus, FineStatusSummary> = {
    UNPAID: { totalAmount: 0, count: 0 },
    PAID: { totalAmount: 0, count: 0 },
    WAIVED: { totalAmount: 0, count: 0 },
  };

  for (const group of fineGroups) {
    fineSummary[group.status] = {
      totalAmount: group._sum.amount ?? 0,
      count: group._count._all,
    };
  }

  return {
    activeLoansCount,
    overdueLoansCount,
    pendingBorrowRequestsCount,
    pendingApplicationsCount,
    copyStatusBreakdown,
    fineSummary,
    recentOverdueLoans,
  };
}
