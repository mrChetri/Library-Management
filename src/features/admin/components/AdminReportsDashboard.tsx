import Link from "next/link";
import type { BookCopyStatus, UserRole } from "@prisma/client";
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Clock,
  IndianRupee,
  Layers,
} from "lucide-react";
import type { OperationalReports } from "../services/reportsService";

interface AdminReportsDashboardProps {
  reports: OperationalReports;
  staffRole: UserRole;
}

const COPY_STATUS_META: Array<{
  status: BookCopyStatus;
  label: string;
  pillClass: string;
}> = [
  {
    status: "AVAILABLE",
    label: "Available",
    pillClass: "bg-[#E7F4EC] text-[#1F6B43]",
  },
  {
    status: "HELD",
    label: "Held",
    pillClass: "bg-[#FEF3C7] text-[#92400E]",
  },
  {
    status: "ON_LOAN",
    label: "On Loan",
    pillClass: "bg-[#E6F0F0] text-[#253B49]",
  },
  {
    status: "MAINTENANCE",
    label: "Maintenance",
    pillClass: "bg-[#EDF1F4] text-[#475569]",
  },
  {
    status: "LOST",
    label: "Lost",
    pillClass: "bg-[#FDE8E8] text-[#B91C1C]",
  },
  {
    status: "WITHDRAWN",
    label: "Withdrawn",
    pillClass: "bg-[#EDF1F4] text-[#475569]",
  },
];

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function AdminReportsDashboard({
  reports,
  staffRole,
}: AdminReportsDashboardProps) {
  const totalCopies = Object.values(reports.copyStatusBreakdown).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-primary)]">
            Operational Reports
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live circulation queues, BookCopy inventory health, and Fine
            collection totals.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[var(--bg-blush)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
          Signed in as {staffRole === "SUPER_ADMIN" ? "Super Admin" : "Librarian"}
        </span>
      </div>

      {/* Primary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/loans"
          className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Active Loans
            </span>
            <BookOpen className="h-4 w-4 text-[var(--text-primary)]" />
          </div>
          <p className="mt-3 font-heading text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {reports.activeLoansCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Currently within 14-day due window
          </p>
        </Link>

        <Link
          href="/admin/loans"
          className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Overdue Loans
            </span>
            <AlertTriangle className="h-4 w-4 text-[#B91C1C]" />
          </div>
          <p className="mt-3 font-heading text-3xl font-bold tabular-nums text-[#B91C1C]">
            {reports.overdueLoansCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Past due date — requires return &amp; fine check
          </p>
        </Link>

        <Link
          href="/admin/requests"
          className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Pending Requests
            </span>
            <Clock className="h-4 w-4 text-[#92400E]" />
          </div>
          <p className="mt-3 font-heading text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {reports.pendingBorrowRequestsCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            BorrowRequests awaiting staff review
          </p>
        </Link>

        <Link
          href="/admin/applications"
          className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Pending Applications
            </span>
            <ClipboardCheck className="h-4 w-4 text-[var(--accent-terracotta)]" />
          </div>
          <p className="mt-3 font-heading text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {reports.pendingApplicationsCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Membership applications awaiting approval
          </p>
        </Link>
      </section>

      {/* BookCopy Status Breakdown & Fine Summary */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--text-primary)]" />
              <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                BookCopy Status Breakdown
              </h2>
            </div>
            <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
              {totalCopies} total copies
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {COPY_STATUS_META.map((item) => (
              <div
                key={item.status}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${item.pillClass}`}
                >
                  {item.label}
                </span>
                <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {reports.copyStatusBreakdown[item.status]}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-[var(--text-primary)]" />
              <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
                Fine Summary
              </h2>
            </div>
            <Link
              href="/admin/fines"
              className="text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
            >
              Manage Fines
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#FDE8E8]/40 p-4">
              <span className="inline-flex rounded-full bg-[#FDE8E8] px-2 py-0.5 text-xs font-semibold text-[#B91C1C]">
                UNPAID
              </span>
              <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-[#B91C1C]">
                ₹{reports.fineSummary.UNPAID.totalAmount}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {reports.fineSummary.UNPAID.count} fine(s)
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#E7F4EC]/40 p-4">
              <span className="inline-flex rounded-full bg-[#E7F4EC] px-2 py-0.5 text-xs font-semibold text-[#1F6B43]">
                PAID
              </span>
              <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-[#1F6B43]">
                ₹{reports.fineSummary.PAID.totalAmount}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {reports.fineSummary.PAID.count} fine(s)
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#EDF1F4]/60 p-4">
              <span className="inline-flex rounded-full bg-[#EDF1F4] px-2 py-0.5 text-xs font-semibold text-[#475569]">
                WAIVED
              </span>
              <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-[#475569]">
                ₹{reports.fineSummary.WAIVED.totalAmount}
              </p>
              <p className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                {reports.fineSummary.WAIVED.count} fine(s)
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Overdue Loans Table */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-white">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">
            Recent Overdue Loans
          </h2>
          <Link
            href="/admin/loans"
            className="text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
          >
            View All Loans
          </Link>
        </div>

        {reports.recentOverdueLoans.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
            No overdue loans right now. All active loans are within their due
            dates.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-blush)] text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Book &amp; Copy</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {reports.recentOverdueLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[var(--bg-blush)]/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {loan.member.fullName ?? loan.member.email ?? "Member"}
                      </div>
                      {loan.member.membershipNumber && (
                        <div className="text-xs tabular-nums text-[var(--text-muted)]">
                          {loan.member.membershipNumber}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text-primary)]">
                        {loan.bookCopy.book.title}
                      </div>
                      <div className="text-xs tabular-nums text-[var(--text-muted)]">
                        Copy {loan.bookCopy.copyCode}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--text-secondary)]">
                      {formatDate(loan.dueAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-[#FDE8E8] px-2.5 py-0.5 text-xs font-semibold text-[#B91C1C]">
                        OVERDUE
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
