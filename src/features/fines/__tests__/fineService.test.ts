import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import {
  recordFinePaymentSchema,
  waiveFineSchema,
} from "../schemas/fineSchema";
import { recordFinePayment, waiveFine } from "../services/fineService";
import {
  recordFinePaymentAction,
  waiveFineAction,
} from "../actions/fineActions";

const mockFineFindUnique = vi.fn();
const mockFineUpdate = vi.fn();
const mockFinePaymentCreate = vi.fn();
const mockAuditLogCreate = vi.fn();
const mockTransaction = vi.fn();

const mockRequireStaff = vi.fn();
const mockRequireSuperAdmin = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireStaff: (...args: unknown[]) => mockRequireStaff(...args),
    requireSuperAdmin: (...args: unknown[]) => mockRequireSuperAdmin(...args),
  };
});

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

function setupTxMocks() {
  const tx = {
    fine: {
      findUnique: (...args: unknown[]) => mockFineFindUnique(...args),
      update: (...args: unknown[]) => mockFineUpdate(...args),
    },
    finePayment: {
      create: (...args: unknown[]) => mockFinePaymentCreate(...args),
    },
    auditLog: {
      create: (...args: unknown[]) => mockAuditLogCreate(...args),
    },
  };

  mockTransaction.mockImplementation(
    async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)
  );
}

describe("fine schemas", () => {
  it("validates recordFinePaymentSchema with optional reference and notes", () => {
    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "fine_1",
        paymentMethod: "CASH",
      }).success
    ).toBe(true);

    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "fine_1",
        paymentMethod: "UPI_OFFLINE",
        reference: "UPI-123456",
        notes: "Collected at front desk",
      }).success
    ).toBe(true);

    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "",
        paymentMethod: "CASH",
      }).success
    ).toBe(false);

    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "fine_1",
        paymentMethod: "CREDIT_CARD",
      }).success
    ).toBe(false);

    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "fine_1",
        paymentMethod: "OTHER",
        reference: "a".repeat(101),
      }).success
    ).toBe(false);

    expect(
      recordFinePaymentSchema.safeParse({
        fineId: "fine_1",
        paymentMethod: "OTHER",
        notes: "n".repeat(301),
      }).success
    ).toBe(false);
  });

  it("validates waiveFineSchema requiring 3-300 char waiveReason", () => {
    expect(
      waiveFineSchema.safeParse({
        fineId: "fine_1",
        waiveReason: "Library closed during due date",
      }).success
    ).toBe(true);

    expect(
      waiveFineSchema.safeParse({
        fineId: "fine_1",
        waiveReason: "no",
      }).success
    ).toBe(false);

    expect(
      waiveFineSchema.safeParse({
        fineId: "fine_1",
        waiveReason: "x".repeat(301),
      }).success
    ).toBe(false);
  });
});

describe("fineService.recordFinePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  it("records full payment, marks fine PAID, and writes FINE_PAYMENT_RECORDED audit log atomically", async () => {
    mockFineFindUnique.mockResolvedValue({
      id: "fine_1",
      memberId: "member_1",
      loanId: "loan_1",
      amount: 50,
      status: "UNPAID",
      payment: null,
    });
    mockFinePaymentCreate.mockResolvedValue({
      id: "pay_1",
      fineId: "fine_1",
      amount: 50,
      receivedById: "staff_1",
      paymentMethod: "UPI_OFFLINE",
      reference: "UPI-999",
      notes: "Paid at desk",
    });
    mockFineUpdate.mockResolvedValue({
      id: "fine_1",
      status: "PAID",
    });

    const result = await recordFinePayment(
      {
        fineId: "fine_1",
        paymentMethod: "UPI_OFFLINE",
        reference: "  UPI-999  ",
        notes: "  Paid at desk  ",
      },
      "staff_1"
    );

    expect(mockFinePaymentCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        fineId: "fine_1",
        amount: 50,
        receivedById: "staff_1",
        paymentMethod: "UPI_OFFLINE",
        reference: "UPI-999",
        notes: "Paid at desk",
        paidAt: expect.any(Date),
      }),
    });

    expect(mockFineUpdate).toHaveBeenCalledWith({
      where: { id: "fine_1" },
      data: { status: "PAID" },
    });

    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "staff_1",
        action: "FINE_PAYMENT_RECORDED",
        entityType: "Fine",
        entityId: "fine_1",
        metadata: {
          finePaymentId: "pay_1",
          memberId: "member_1",
          loanId: "loan_1",
          amount: 50,
          paymentMethod: "UPI_OFFLINE",
          reference: "UPI-999",
        },
      }),
    });

    expect(result.fine.status).toBe("PAID");
    expect(result.payment.id).toBe("pay_1");
  });

  it("throws when fine does not exist", async () => {
    mockFineFindUnique.mockResolvedValue(null);

    await expect(
      recordFinePayment(
        { fineId: "missing", paymentMethod: "CASH" },
        "staff_1"
      )
    ).rejects.toThrow("Fine not found");

    expect(mockFinePaymentCreate).not.toHaveBeenCalled();
    expect(mockFineUpdate).not.toHaveBeenCalled();
    expect(mockAuditLogCreate).not.toHaveBeenCalled();
  });

  it("throws when fine is already PAID or WAIVED", async () => {
    mockFineFindUnique.mockResolvedValue({
      id: "fine_1",
      status: "PAID",
      payment: null,
    });

    await expect(
      recordFinePayment(
        { fineId: "fine_1", paymentMethod: "CASH" },
        "staff_1"
      )
    ).rejects.toThrow("Only unpaid fines can be settled");

    expect(mockFinePaymentCreate).not.toHaveBeenCalled();
  });

  it("throws when a FinePayment already exists for the fine", async () => {
    mockFineFindUnique.mockResolvedValue({
      id: "fine_1",
      status: "UNPAID",
      payment: { id: "pay_existing" },
    });

    await expect(
      recordFinePayment(
        { fineId: "fine_1", paymentMethod: "CASH" },
        "staff_1"
      )
    ).rejects.toThrow("A payment has already been recorded for this fine");

    expect(mockFinePaymentCreate).not.toHaveBeenCalled();
    expect(mockFineUpdate).not.toHaveBeenCalled();
  });
});

describe("fineService.waiveFine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  it("waives an unpaid fine, stores waivedById/reason/waivedAt, and writes FINE_WAIVED audit log", async () => {
    mockFineFindUnique.mockResolvedValue({
      id: "fine_2",
      memberId: "member_2",
      loanId: "loan_2",
      amount: 30,
      status: "UNPAID",
      payment: null,
    });
    mockFineUpdate.mockResolvedValue({
      id: "fine_2",
      status: "WAIVED",
      waivedById: "admin_1",
      waiveReason: "Public holiday grace period",
    });

    const result = await waiveFine(
      {
        fineId: "fine_2",
        waiveReason: "  Public holiday grace period  ",
      },
      "admin_1"
    );

    expect(mockFineUpdate).toHaveBeenCalledWith({
      where: { id: "fine_2" },
      data: {
        status: "WAIVED",
        waivedById: "admin_1",
        waiveReason: "Public holiday grace period",
        waivedAt: expect.any(Date),
      },
    });

    expect(mockAuditLogCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "admin_1",
        action: "FINE_WAIVED",
        entityType: "Fine",
        entityId: "fine_2",
        metadata: {
          memberId: "member_2",
          loanId: "loan_2",
          amount: 30,
          waiveReason: "Public holiday grace period",
        },
      }),
    });

    expect(result.status).toBe("WAIVED");
  });

  it("throws when fine is not UNPAID", async () => {
    mockFineFindUnique.mockResolvedValue({
      id: "fine_2",
      status: "PAID",
      payment: { id: "pay_1" },
    });

    await expect(
      waiveFine(
        { fineId: "fine_2", waiveReason: "Goodwill waiver" },
        "admin_1"
      )
    ).rejects.toThrow("Only unpaid fines can be waived");

    expect(mockFineUpdate).not.toHaveBeenCalled();
    expect(mockAuditLogCreate).not.toHaveBeenCalled();
  });
});

describe("fineActions authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTxMocks();
  });

  it("recordFinePaymentAction allows staff (Librarian/Super Admin) and blocks non-staff", async () => {
    mockRequireStaff.mockRejectedValueOnce(
      new AuthError("FORBIDDEN", "Staff access required", 403)
    );

    const forbidden = await recordFinePaymentAction({
      fineId: "fine_1",
      paymentMethod: "CASH",
    });
    expect(forbidden).toEqual({
      ok: false,
      error: "Staff access required",
    });

    mockRequireStaff.mockResolvedValueOnce({
      id: "librarian_1",
      role: "LIBRARIAN",
    });
    mockFineFindUnique.mockResolvedValueOnce({
      id: "fine_1",
      memberId: "m1",
      loanId: "l1",
      amount: 20,
      status: "UNPAID",
      payment: null,
    });
    mockFinePaymentCreate.mockResolvedValueOnce({ id: "pay_1" });
    mockFineUpdate.mockResolvedValueOnce({ id: "fine_1", status: "PAID" });

    const allowed = await recordFinePaymentAction({
      fineId: "fine_1",
      paymentMethod: "CASH",
    });
    expect(allowed.ok).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/member/fines");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/fines");
  });

  it("waiveFineAction blocks Librarian and Member, allowing only Super Admin", async () => {
    mockRequireSuperAdmin.mockRejectedValueOnce(
      new AuthError("FORBIDDEN", "Super Admin access required", 403)
    );

    const librarianAttempt = await waiveFineAction({
      fineId: "fine_2",
      waiveReason: "Librarian trying to waive",
    });
    expect(librarianAttempt).toEqual({
      ok: false,
      error: "Super Admin access required",
    });
    expect(mockTransaction).not.toHaveBeenCalled();

    mockRequireSuperAdmin.mockResolvedValueOnce({
      id: "super_admin_1",
      role: "SUPER_ADMIN",
    });
    mockFineFindUnique.mockResolvedValueOnce({
      id: "fine_2",
      memberId: "m2",
      loanId: "l2",
      amount: 40,
      status: "UNPAID",
      payment: null,
    });
    mockFineUpdate.mockResolvedValueOnce({ id: "fine_2", status: "WAIVED" });

    const superAdminAttempt = await waiveFineAction({
      fineId: "fine_2",
      waiveReason: "Approved by Super Admin",
    });
    expect(superAdminAttempt.ok).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/member/fines");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/fines");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/audit");
  });
});
