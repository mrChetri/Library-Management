import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import { updateStaffRoleAction } from "../actions/staffRoleActions";
import { listRecentAuditLogs } from "../services/auditQueryService";
import { getOperationalReports } from "../services/reportsService";
import { updateLibrarySettingsAction } from "@/features/settings/actions/settingsActions";

const mockRequireSuperAdmin = vi.fn();
const mockRequireStaff = vi.fn();
const mockRevalidatePath = vi.fn();

const mockUserFindUnique = vi.fn();
const mockUserUpdate = vi.fn();
const mockUserCount = vi.fn();
const mockSettingFindUnique = vi.fn();
const mockSettingUpsert = vi.fn();
const mockAuditCreate = vi.fn();
const mockAuditFindMany = vi.fn();
const mockLoanCount = vi.fn();
const mockLoanFindMany = vi.fn();
const mockBorrowRequestCount = vi.fn();
const mockBookCopyGroupBy = vi.fn();
const mockFineGroupBy = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireSuperAdmin: () => mockRequireSuperAdmin(),
    requireStaff: () => mockRequireStaff(),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/db/prisma", () => {
  const tx = {
    userProfile: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    librarySetting: {
      findUnique: (...args: unknown[]) => mockSettingFindUnique(...args),
      upsert: (...args: unknown[]) => mockSettingUpsert(...args),
    },
    auditLog: {
      create: (...args: unknown[]) => mockAuditCreate(...args),
    },
  };

  return {
    prisma: {
      userProfile: {
        findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
        update: (...args: unknown[]) => mockUserUpdate(...args),
        count: (...args: unknown[]) => mockUserCount(...args),
      },
      librarySetting: {
        findUnique: (...args: unknown[]) => mockSettingFindUnique(...args),
        upsert: (...args: unknown[]) => mockSettingUpsert(...args),
      },
      auditLog: {
        create: (...args: unknown[]) => mockAuditCreate(...args),
        findMany: (...args: unknown[]) => mockAuditFindMany(...args),
      },
      loan: {
        count: (...args: unknown[]) => mockLoanCount(...args),
        findMany: (...args: unknown[]) => mockLoanFindMany(...args),
      },
      borrowRequest: {
        count: (...args: unknown[]) => mockBorrowRequestCount(...args),
      },
      bookCopy: {
        groupBy: (...args: unknown[]) => mockBookCopyGroupBy(...args),
      },
      fine: {
        groupBy: (...args: unknown[]) => mockFineGroupBy(...args),
      },
      $transaction: (fn: (client: typeof tx) => Promise<unknown>) =>
        mockTransaction(fn, tx),
    },
  };
});

describe("governanceActions & operational reports (Issue #10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireSuperAdmin.mockResolvedValue({
      id: "sa_1",
      role: "SUPER_ADMIN",
    });
    mockRequireStaff.mockResolvedValue({
      id: "lib_1",
      role: "LIBRARIAN",
    });
    mockTransaction.mockImplementation(
      async (fn: (client: unknown) => Promise<unknown>, tx: unknown) => fn(tx)
    );
  });

  describe("Super Admin authorization enforcement", () => {
    it("blocks Librarian and Member accounts from staff role changes and settings updates", async () => {
      mockRequireSuperAdmin.mockRejectedValue(
        new AuthError("FORBIDDEN", "Super Admin access required", 403)
      );

      const roleResult = await updateStaffRoleAction({
        targetUserId: "user_2",
        role: "LIBRARIAN",
      });
      expect(roleResult).toEqual({
        ok: false,
        error: "Super Admin access required",
      });

      const settingsResult = await updateLibrarySettingsAction({
        dailyFineRate: 15,
        holdExpiryDays: 3,
      });
      expect(settingsResult).toEqual({
        ok: false,
        error: "Super Admin access required",
      });

      expect(mockUserUpdate).not.toHaveBeenCalled();
      expect(mockSettingUpsert).not.toHaveBeenCalled();
      expect(mockAuditCreate).not.toHaveBeenCalled();
    });
  });

  describe("Staff role management", () => {
    it("prevents demoting self or modifying a Super Admin account", async () => {
      const selfResult = await updateStaffRoleAction({
        targetUserId: "sa_1",
        role: "MEMBER",
      });
      expect(selfResult).toEqual({
        ok: false,
        error: "You cannot change your own role.",
      });

      mockUserFindUnique.mockResolvedValue({
        id: "sa_2",
        role: "SUPER_ADMIN",
        archivedAt: null,
      });
      const superAdminResult = await updateStaffRoleAction({
        targetUserId: "sa_2",
        role: "LIBRARIAN",
      });
      expect(superAdminResult).toEqual({
        ok: false,
        error: "Super Admin accounts cannot be modified here.",
      });
      expect(mockUserUpdate).not.toHaveBeenCalled();
    });

    it("promotes a Member to Librarian and records STAFF_ROLE_UPDATED audit log", async () => {
      mockUserFindUnique.mockResolvedValue({
        id: "user_2",
        role: "MEMBER",
        archivedAt: null,
      });
      mockUserUpdate.mockResolvedValue({
        id: "user_2",
        role: "LIBRARIAN",
      });

      const result = await updateStaffRoleAction({
        targetUserId: "user_2",
        role: "LIBRARIAN",
      });

      expect(result.ok).toBe(true);
      expect(mockUserUpdate).toHaveBeenCalledWith({
        where: { id: "user_2" },
        data: { role: "LIBRARIAN" },
      });
      expect(mockAuditCreate).toHaveBeenCalledWith({
        data: {
          actorId: "sa_1",
          action: "STAFF_ROLE_UPDATED",
          entityType: "UserProfile",
          entityId: "user_2",
          metadata: {
            previousRole: "MEMBER",
            nextRole: "LIBRARIAN",
          },
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/staff");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/audit");
    });
  });

  describe("Library settings", () => {
    it("validates bounds (dailyFineRate >= 0, holdExpiryDays >= 1)", async () => {
      const invalidRate = await updateLibrarySettingsAction({
        dailyFineRate: -5,
        holdExpiryDays: 2,
      });
      expect(invalidRate.ok).toBe(false);

      const invalidHold = await updateLibrarySettingsAction({
        dailyFineRate: 10,
        holdExpiryDays: 0,
      });
      expect(invalidHold.ok).toBe(false);
      expect(mockSettingUpsert).not.toHaveBeenCalled();
    });

    it("updates LibrarySetting singleton and writes LIBRARY_SETTINGS_UPDATED audit log", async () => {
      mockSettingFindUnique.mockResolvedValue({
        id: "default",
        dailyFineRate: 10,
        holdExpiryDays: 2,
      });
      mockSettingUpsert.mockResolvedValue({
        id: "default",
        dailyFineRate: 20,
        holdExpiryDays: 3,
      });

      const result = await updateLibrarySettingsAction({
        dailyFineRate: 20,
        holdExpiryDays: 3,
      });

      expect(result.ok).toBe(true);
      expect(mockSettingUpsert).toHaveBeenCalledWith({
        where: { id: "default" },
        update: { dailyFineRate: 20, holdExpiryDays: 3 },
        create: { id: "default", dailyFineRate: 20, holdExpiryDays: 3 },
      });
      expect(mockAuditCreate).toHaveBeenCalledWith({
        data: {
          actorId: "sa_1",
          action: "LIBRARY_SETTINGS_UPDATED",
          entityType: "LibrarySetting",
          entityId: "default",
          metadata: {
            previousDailyFineRate: 10,
            previousHoldExpiryDays: 2,
            dailyFineRate: 20,
            holdExpiryDays: 3,
          },
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/settings");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/audit");
    });
  });

  describe("Audit log viewer query", () => {
    it("returns recent AuditLog entries ordered newest first with actor details", async () => {
      const now = new Date("2026-12-03T12:00:00.000Z");
      mockAuditFindMany.mockResolvedValue([
        {
          id: "aud_1",
          actorId: "sa_1",
          action: "LIBRARY_SETTINGS_UPDATED",
          entityType: "LibrarySetting",
          entityId: "default",
          metadata: { dailyFineRate: 20 },
          createdAt: now,
          actor: {
            id: "sa_1",
            fullName: "Admin User",
            email: "admin@library.test",
            role: "SUPER_ADMIN",
          },
        },
      ]);

      const logs = await listRecentAuditLogs(25);
      expect(mockAuditFindMany).toHaveBeenCalledWith({
        take: 25,
        orderBy: { createdAt: "desc" },
        include: {
          actor: {
            select: {
              id: true,
              fullName: true,
              email: true,
              role: true,
            },
          },
        },
      });
      expect(logs).toHaveLength(1);
      expect(logs[0]?.action).toBe("LIBRARY_SETTINGS_UPDATED");
    });
  });

  describe("Operational reports", () => {
    it("aggregates loan counts, pending queues, copy statuses, fine totals, and recent overdue loans", async () => {
      mockLoanCount.mockResolvedValueOnce(12).mockResolvedValueOnce(3);
      mockBorrowRequestCount.mockResolvedValue(4);
      mockUserCount.mockResolvedValue(2);
      mockBookCopyGroupBy.mockResolvedValue([
        { status: "AVAILABLE", _count: { _all: 30 } },
        { status: "HELD", _count: { _all: 4 } },
        { status: "ON_LOAN", _count: { _all: 15 } },
        { status: "MAINTENANCE", _count: { _all: 1 } },
      ]);
      mockFineGroupBy.mockResolvedValue([
        { status: "UNPAID", _sum: { amount: 250 }, _count: { _all: 5 } },
        { status: "PAID", _sum: { amount: 1200 }, _count: { _all: 12 } },
        { status: "WAIVED", _sum: { amount: 100 }, _count: { _all: 2 } },
      ]);
      mockLoanFindMany.mockResolvedValue([
        {
          id: "loan_od_1",
          dueAt: new Date("2026-12-01T00:00:00.000Z"),
          status: "OVERDUE",
          member: {
            id: "mem_1",
            fullName: "Asha Rao",
            email: "asha@example.com",
            membershipNumber: "LIB-0001",
          },
          bookCopy: {
            copyCode: "CP-101",
            book: {
              title: "Clean Architecture",
              author: "Robert C. Martin",
            },
          },
        },
      ]);

      const report = await getOperationalReports(
        new Date("2026-12-03T00:00:00.000Z")
      );

      expect(report.activeLoansCount).toBe(12);
      expect(report.overdueLoansCount).toBe(3);
      expect(report.pendingBorrowRequestsCount).toBe(4);
      expect(report.pendingApplicationsCount).toBe(2);
      expect(report.copyStatusBreakdown).toEqual({
        AVAILABLE: 30,
        HELD: 4,
        ON_LOAN: 15,
        MAINTENANCE: 1,
        LOST: 0,
        WITHDRAWN: 0,
      });
      expect(report.fineSummary).toEqual({
        UNPAID: { totalAmount: 250, count: 5 },
        PAID: { totalAmount: 1200, count: 12 },
        WAIVED: { totalAmount: 100, count: 2 },
      });
      expect(report.recentOverdueLoans).toHaveLength(1);
      expect(report.recentOverdueLoans[0]?.bookCopy.copyCode).toBe("CP-101");
    });
  });
});
