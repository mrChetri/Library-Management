import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/cron/daily-maintenance/route";
import { runDailyMaintenance } from "../services/dailyMaintenanceService";

interface StoredNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  readAt: Date | null;
  emailSentAt: Date | null;
  idempotencyKey: string | null;
  createdAt: Date;
}

const notificationStore = new Map<string, StoredNotification>();
let idCounter = 0;

const mockBorrowRequestFindMany = vi.fn();
const mockBorrowRequestUpdateMany = vi.fn();
const mockBookCopyUpdateMany = vi.fn();
const mockLoanFindMany = vi.fn();
const mockLoanUpdateMany = vi.fn();
const mockUserProfileFindUnique = vi.fn();
const mockTransaction = vi.fn();

const mockNotificationFindUnique = vi.fn();
const mockNotificationCreate = vi.fn();
const mockNotificationUpdate = vi.fn();

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    $transaction: (...args: unknown[]) => mockTransaction(...args),
    borrowRequest: {
      findMany: (...args: unknown[]) => mockBorrowRequestFindMany(...args),
      updateMany: (...args: unknown[]) => mockBorrowRequestUpdateMany(...args),
    },
    bookCopy: {
      updateMany: (...args: unknown[]) => mockBookCopyUpdateMany(...args),
    },
    loan: {
      findMany: (...args: unknown[]) => mockLoanFindMany(...args),
      updateMany: (...args: unknown[]) => mockLoanUpdateMany(...args),
    },
    userProfile: {
      findUnique: (...args: unknown[]) => mockUserProfileFindUnique(...args),
    },
    notification: {
      findUnique: (...args: unknown[]) => mockNotificationFindUnique(...args),
      create: (...args: unknown[]) => mockNotificationCreate(...args),
      update: (...args: unknown[]) => mockNotificationUpdate(...args),
    },
  },
}));

function setupNotificationStoreMocks() {
  mockNotificationFindUnique.mockImplementation(
    async ({ where }: { where: { idempotencyKey?: string; id?: string } }) => {
      if (where.idempotencyKey) {
        for (const item of notificationStore.values()) {
          if (item.idempotencyKey === where.idempotencyKey) {
            return item;
          }
        }
      }
      if (where.id) {
        return notificationStore.get(where.id) ?? null;
      }
      return null;
    }
  );

  mockNotificationCreate.mockImplementation(
    async ({
      data,
    }: {
      data: {
        userId: string;
        type: string;
        title: string;
        message: string;
        idempotencyKey?: string;
      };
    }) => {
      idCounter += 1;
      const created: StoredNotification = {
        id: `notif_${idCounter}`,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        readAt: null,
        emailSentAt: null,
        idempotencyKey: data.idempotencyKey ?? null,
        createdAt: new Date(),
      };
      notificationStore.set(created.id, created);
      return created;
    }
  );

  mockNotificationUpdate.mockImplementation(
    async ({
      where,
      data,
    }: {
      where: { id: string };
      data: { emailSentAt?: Date };
    }) => {
      const existing = notificationStore.get(where.id);
      if (!existing) {
        throw new Error("Notification not found");
      }
      const updated = { ...existing, ...data };
      notificationStore.set(where.id, updated);
      return updated;
    }
  );
}

describe("daily maintenance cron route & service", () => {
  const originalCronSecret = process.env.CRON_SECRET;
  const originalResendKey = process.env.RESEND_API_KEY;
  const originalEmailFrom = process.env.EMAIL_FROM;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    notificationStore.clear();
    idCounter = 0;
    setupNotificationStoreMocks();

    mockTransaction.mockImplementation(
      async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          borrowRequest: {
            updateMany: (...args: unknown[]) =>
              mockBorrowRequestUpdateMany(...args),
          },
          bookCopy: {
            updateMany: (...args: unknown[]) =>
              mockBookCopyUpdateMany(...args),
          },
        })
    );

    delete process.env.CRON_SECRET;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    process.env.CRON_SECRET = originalCronSecret;
    process.env.RESEND_API_KEY = originalResendKey;
    process.env.EMAIL_FROM = originalEmailFrom;
    global.fetch = originalFetch;
  });

  describe("CRON_SECRET authentication", () => {
    it("returns 500 when CRON_SECRET is unset", async () => {
      const request = new Request("http://localhost/api/cron/daily-maintenance", {
        method: "GET",
      });

      const response = await GET(request);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: "CRON_SECRET is not configured",
      });
    });

    it("returns 401 when Authorization header and x-cron-secret are missing", async () => {
      process.env.CRON_SECRET = "super-secret-cron-token";

      const request = new Request("http://localhost/api/cron/daily-maintenance", {
        method: "GET",
      });

      const response = await GET(request);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "Unauthorized" });
    });

    it("returns 401 when Bearer token is invalid", async () => {
      process.env.CRON_SECRET = "super-secret-cron-token";

      const request = new Request("http://localhost/api/cron/daily-maintenance", {
        method: "POST",
        headers: {
          Authorization: "Bearer wrong-token",
        },
      });

      const response = await POST(request);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "Unauthorized" });
    });

    it("returns 200 and runs maintenance when Bearer token matches CRON_SECRET", async () => {
      process.env.CRON_SECRET = "super-secret-cron-token";
      mockBorrowRequestFindMany.mockResolvedValue([]);
      mockLoanFindMany.mockResolvedValue([]);

      const request = new Request("http://localhost/api/cron/daily-maintenance", {
        method: "GET",
        headers: {
          Authorization: "Bearer super-secret-cron-token",
        },
      });

      const response = await GET(request);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        ok: true,
        expiredHoldsCount: 0,
        overdueLoansCount: 0,
        dueRemindersSentCount: 0,
      });
    });
  });

  describe("runDailyMaintenance & idempotency", () => {
    it("expires holds, marks overdue loans, sends 2-day reminders, and produces zero duplicates on re-run", async () => {
      const now = new Date("2026-12-03T12:00:00.000Z");

      process.env.RESEND_API_KEY = "re_test_key";
      process.env.EMAIL_FROM = "Library <noreply@library.test>";

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      });
      global.fetch = mockFetch as unknown as typeof fetch;

      mockUserProfileFindUnique.mockImplementation(
        async ({ where }: { where: { id: string } }) => {
          if (where.id === "member_1") {
            return { email: "member1@example.com" };
          }
          if (where.id === "member_2") {
            return { email: "member2@example.com" };
          }
          return { email: null };
        }
      );

      // Stateful mocks for first vs second run
      let holdExpired = false;
      let loanOverdue = false;

      mockBorrowRequestFindMany.mockImplementation(async () =>
        holdExpired
          ? []
          : [
              {
                id: "req_1",
                memberId: "member_1",
                allocatedCopyId: "copy_1",
                book: { title: "The Pragmatic Programmer" },
              },
            ]
      );

      mockBorrowRequestUpdateMany.mockImplementation(async () => {
        if (holdExpired) return { count: 0 };
        holdExpired = true;
        return { count: 1 };
      });
      mockBookCopyUpdateMany.mockResolvedValue({ count: 1 });

      mockLoanFindMany.mockImplementation(
        async ({ where }: { where: { dueAt?: { lt?: Date; gte?: Date } } }) => {
          // Overdue query uses dueAt: { lt: now }
          if (where.dueAt && "lt" in where.dueAt) {
            return loanOverdue
              ? []
              : [
                  {
                    id: "loan_overdue_1",
                    memberId: "member_2",
                    dueAt: new Date("2026-12-01T12:00:00.000Z"),
                    bookCopy: {
                      book: { title: "Clean Code" },
                    },
                  },
                ];
          }
          // Due-soon query still matches on re-run (loan remains ACTIVE until dueAt)
          return [
            {
              id: "loan_due_soon_1",
              memberId: "member_1",
              dueAt: new Date("2026-12-04T12:00:00.000Z"),
              bookCopy: {
                book: { title: "Designing Data-Intensive Applications" },
              },
            },
          ];
        }
      );

      mockLoanUpdateMany.mockImplementation(async () => {
        if (loanOverdue) return { count: 0 };
        loanOverdue = true;
        return { count: 1 };
      });

      // First run
      const firstSummary = await runDailyMaintenance(now);
      expect(firstSummary).toEqual({
        expiredHoldsCount: 1,
        overdueLoansCount: 1,
        dueRemindersSentCount: 1,
      });

      expect(mockBorrowRequestUpdateMany).toHaveBeenCalledWith({
        where: { id: "req_1", status: "APPROVED" },
        data: { status: "EXPIRED" },
      });
      expect(mockBookCopyUpdateMany).toHaveBeenCalledWith({
        where: { id: "copy_1", status: "HELD" },
        data: { status: "AVAILABLE" },
      });
      expect(mockLoanUpdateMany).toHaveBeenCalledWith({
        where: { id: "loan_overdue_1", status: "ACTIVE" },
        data: { status: "OVERDUE" },
      });

      const createdNotifications = Array.from(notificationStore.values());
      expect(createdNotifications).toHaveLength(3);
      expect(createdNotifications.map((n) => n.idempotencyKey)).toEqual([
        "hold-expired:req_1",
        "loan-overdue:loan_overdue_1",
        "loan-due-reminder:loan_due_soon_1",
      ]);
      expect(createdNotifications.every((n) => n.emailSentAt !== null)).toBe(
        true
      );
      expect(mockFetch).toHaveBeenCalledTimes(3);

      // Second run (same timestamp — due-soon loan is still ACTIVE and in window)
      const secondSummary = await runDailyMaintenance(now);
      expect(secondSummary).toEqual({
        expiredHoldsCount: 0,
        overdueLoansCount: 0,
        dueRemindersSentCount: 0,
      });

      // Zero duplicate notifications and zero duplicate emails
      expect(notificationStore.size).toBe(3);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });
});
