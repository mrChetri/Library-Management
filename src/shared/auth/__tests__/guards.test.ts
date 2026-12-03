import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  AuthError,
  requireUserProfile,
  requireStaff,
  requireSuperAdmin,
} from "../guards";

const mockAuth = vi.fn();
const mockFindUnique = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    userProfile: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

describe("Server-side auth & role guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.INITIAL_SUPER_ADMIN_CLERK_ID;
  });

  it("blocks unauthenticated requests with 401 AuthError", async () => {
    mockAuth.mockResolvedValue({ userId: null });

    await expect(requireUserProfile()).rejects.toThrow(AuthError);
    await expect(requireUserProfile()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
  });

  it("blocks archived user profiles with 403 AuthError", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockFindUnique.mockResolvedValue({
      id: "prof_1",
      clerkUserId: "user_123",
      role: "MEMBER",
      membershipStatus: "NONE",
      archivedAt: new Date("2026-01-01T00:00:00Z"),
    });

    await expect(requireUserProfile()).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
  });

  it("blocks MEMBER accounts from requireStaff", async () => {
    mockAuth.mockResolvedValue({ userId: "user_member" });
    mockFindUnique.mockResolvedValue({
      id: "prof_member",
      clerkUserId: "user_member",
      role: "MEMBER",
      membershipStatus: "APPROVED",
      archivedAt: null,
    });

    await expect(requireStaff()).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
  });

  it("allows LIBRARIAN accounts in requireStaff but blocks them from requireSuperAdmin", async () => {
    mockAuth.mockResolvedValue({ userId: "user_lib" });
    mockFindUnique.mockResolvedValue({
      id: "prof_lib",
      clerkUserId: "user_lib",
      role: "LIBRARIAN",
      membershipStatus: "APPROVED",
      archivedAt: null,
    });

    const staffProfile = await requireStaff();
    expect(staffProfile.role).toBe("LIBRARIAN");

    await expect(requireSuperAdmin()).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
  });

  it("allows SUPER_ADMIN accounts in both requireStaff and requireSuperAdmin", async () => {
    mockAuth.mockResolvedValue({ userId: "user_sa" });
    mockFindUnique.mockResolvedValue({
      id: "prof_sa",
      clerkUserId: "user_sa",
      role: "SUPER_ADMIN",
      membershipStatus: "APPROVED",
      archivedAt: null,
    });

    const staffProfile = await requireStaff();
    const adminProfile = await requireSuperAdmin();
    expect(staffProfile.role).toBe("SUPER_ADMIN");
    expect(adminProfile.role).toBe("SUPER_ADMIN");
  });

  it("auto-provisions a new profile as SUPER_ADMIN when clerkUserId matches INITIAL_SUPER_ADMIN_CLERK_ID", async () => {
    process.env.INITIAL_SUPER_ADMIN_CLERK_ID = "user_bootstrap_sa";
    mockAuth.mockResolvedValue({ userId: "user_bootstrap_sa" });
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue({
      id: "prof_sa",
      clerkUserId: "user_bootstrap_sa",
      role: "SUPER_ADMIN",
      membershipStatus: "NONE",
      archivedAt: null,
    });

    const profile = await requireSuperAdmin();
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        clerkUserId: "user_bootstrap_sa",
        role: "SUPER_ADMIN",
      },
    });
    expect(profile.role).toBe("SUPER_ADMIN");
  });
});
