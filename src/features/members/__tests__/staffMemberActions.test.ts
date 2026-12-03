import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import {
  approveMembershipApplicationAction,
  rejectMembershipApplicationAction,
  suspendMemberAction,
  reactivateMemberAction,
} from "../actions/staffMemberActions";

const mockRequireStaff = vi.fn();
const mockRevalidatePath = vi.fn();
const mockFindUnique = vi.fn();
const mockCount = vi.fn();
const mockUpdate = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireStaff: () => mockRequireStaff(),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    userProfile: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      count: (...args: unknown[]) => mockCount(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("staffMemberActions (Librarian & Super Admin)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireStaff.mockResolvedValue({
      id: "staff_1",
      role: "LIBRARIAN",
    });
    mockTransaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          userProfile: {
            findUnique: mockFindUnique,
            count: mockCount,
            update: mockUpdate,
          },
        })
    );
  });

  it("blocks MEMBER accounts from staff membership actions", async () => {
    mockRequireStaff.mockRejectedValue(
      new AuthError("FORBIDDEN", "Staff access required", 403)
    );

    const approveResult = await approveMembershipApplicationAction({
      memberId: "m_1",
    });
    expect(approveResult).toEqual({
      ok: false,
      error: "Staff access required",
    });

    const suspendResult = await suspendMemberAction({
      memberId: "m_1",
      reason: "Overdue items",
    });
    expect(suspendResult).toEqual({
      ok: false,
      error: "Staff access required",
    });
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("approves a PENDING applicant and atomically generates a unique membershipNumber", async () => {
    mockFindUnique
      .mockResolvedValueOnce({
        id: "m_1",
        membershipStatus: "PENDING",
        membershipNumber: null,
        archivedAt: null,
      })
      .mockResolvedValueOnce(null);
    mockCount.mockResolvedValue(4);
    mockUpdate.mockResolvedValue({
      id: "m_1",
      membershipStatus: "APPROVED",
      membershipNumber: "LIB-2026-0005",
    });

    const result = await approveMembershipApplicationAction({
      memberId: "m_1",
    });

    expect(result.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "m_1" },
      data: {
        membershipStatus: "APPROVED",
        membershipNumber: expect.stringMatching(/^LIB-\d{4}-\d{4}$/),
        rejectionReason: null,
        suspendedReason: null,
      },
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/applications");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/member/profile");
  });

  it("rejects a PENDING applicant with a required reason", async () => {
    const invalidResult = await rejectMembershipApplicationAction({
      memberId: "m_1",
      reason: "",
    });
    expect(invalidResult.ok).toBe(false);

    mockFindUnique.mockResolvedValue({
      id: "m_1",
      membershipStatus: "PENDING",
      archivedAt: null,
    });
    mockUpdate.mockResolvedValue({
      id: "m_1",
      membershipStatus: "REJECTED",
      rejectionReason: "Incomplete street address",
    });

    const validResult = await rejectMembershipApplicationAction({
      memberId: "m_1",
      reason: "Incomplete street address",
    });
    expect(validResult.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "m_1" },
      data: {
        membershipStatus: "REJECTED",
        rejectionReason: "Incomplete street address",
      },
    });
  });

  it("suspends an APPROVED member with reason and reactivates a SUSPENDED member", async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: "m_1",
      membershipStatus: "APPROVED",
      archivedAt: null,
    });
    mockUpdate.mockResolvedValueOnce({
      id: "m_1",
      membershipStatus: "SUSPENDED",
      suspendedReason: "Repeated late returns",
    });

    const suspendResult = await suspendMemberAction({
      memberId: "m_1",
      reason: "Repeated late returns",
    });
    expect(suspendResult.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "m_1" },
      data: {
        membershipStatus: "SUSPENDED",
        suspendedReason: "Repeated late returns",
      },
    });

    mockFindUnique.mockResolvedValueOnce({
      id: "m_1",
      membershipStatus: "SUSPENDED",
      archivedAt: null,
    });
    mockUpdate.mockResolvedValueOnce({
      id: "m_1",
      membershipStatus: "APPROVED",
      suspendedReason: null,
    });

    const reactivateResult = await reactivateMemberAction({
      memberId: "m_1",
    });
    expect(reactivateResult.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "m_1" },
      data: {
        membershipStatus: "APPROVED",
        suspendedReason: null,
      },
    });
  });
});
