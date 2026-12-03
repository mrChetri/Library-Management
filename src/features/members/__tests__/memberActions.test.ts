import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import { submitMembershipApplicationAction } from "../actions/memberActions";

const mockRequireUserProfile = vi.fn();
const mockRevalidatePath = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireUserProfile: () => mockRequireUserProfile(),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    userProfile: {
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

describe("submitMembershipApplicationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthenticated callers", async () => {
    mockRequireUserProfile.mockRejectedValue(
      new AuthError("UNAUTHENTICATED", "Authentication required", 401)
    );

    const result = await submitMembershipApplicationAction({
      fullName: "Asha Rao",
      phoneNumber: "9876543210",
      address: "14 Heritage Lane",
    });

    expect(result).toEqual({ ok: false, error: "Authentication required" });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("validates application fields with Zod", async () => {
    mockRequireUserProfile.mockResolvedValue({
      id: "prof_1",
      membershipStatus: "NONE",
    });

    const result = await submitMembershipApplicationAction({
      fullName: "A",
      phoneNumber: "12",
      address: "Hi",
    });

    expect(result.ok).toBe(false);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("transitions NONE to PENDING and clears rejectionReason", async () => {
    mockRequireUserProfile.mockResolvedValue({
      id: "prof_1",
      membershipStatus: "NONE",
    });
    mockUpdate.mockResolvedValue({
      id: "prof_1",
      membershipStatus: "PENDING",
    });

    const result = await submitMembershipApplicationAction({
      fullName: "Asha Rao",
      phoneNumber: "+91 98765 43210",
      address: "14 Heritage Lane, Reading District",
    });

    expect(result.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "prof_1" },
      data: {
        fullName: "Asha Rao",
        phoneNumber: "+91 98765 43210",
        address: "14 Heritage Lane, Reading District",
        membershipStatus: "PENDING",
        rejectionReason: null,
      },
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/member");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/applications");
  });

  it("allows REJECTED applicants to edit details and re-apply to PENDING", async () => {
    mockRequireUserProfile.mockResolvedValue({
      id: "prof_2",
      membershipStatus: "REJECTED",
    });
    mockUpdate.mockResolvedValue({
      id: "prof_2",
      membershipStatus: "PENDING",
    });

    const result = await submitMembershipApplicationAction({
      fullName: "Rohan Verma",
      phoneNumber: "9876501234",
      address: "22 Library Road, Sector 4",
    });

    expect(result.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "prof_2" },
      data: {
        fullName: "Rohan Verma",
        phoneNumber: "9876501234",
        address: "22 Library Road, Sector 4",
        membershipStatus: "PENDING",
        rejectionReason: null,
      },
    });
  });

  it("blocks re-submission when status is PENDING, APPROVED, or SUSPENDED", async () => {
    for (const status of ["PENDING", "APPROVED", "SUSPENDED"] as const) {
      mockRequireUserProfile.mockResolvedValue({
        id: "prof_3",
        membershipStatus: status,
      });

      const result = await submitMembershipApplicationAction({
        fullName: "Asha Rao",
        phoneNumber: "9876543210",
        address: "14 Heritage Lane",
      });

      expect(result.ok).toBe(false);
    }
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
