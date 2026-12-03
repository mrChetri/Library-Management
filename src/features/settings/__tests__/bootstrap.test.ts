import { describe, it, expect, vi, beforeEach } from "vitest";
import { bootstrapLibraryFoundation } from "../services/bootstrap";

const mockSettingUpsert = vi.fn();
const mockUserUpsert = vi.fn();

const mockDb = {
  librarySetting: {
    upsert: (...args: unknown[]) => mockSettingUpsert(...args),
  },
  userProfile: {
    upsert: (...args: unknown[]) => mockUserUpsert(...args),
  },
};

describe("bootstrapLibraryFoundation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettingUpsert.mockResolvedValue({
      id: "default",
      dailyFineRate: 10,
      holdExpiryDays: 2,
    });
    mockUserUpsert.mockResolvedValue({
      id: "prof_1",
      clerkUserId: "user_sa",
      role: "SUPER_ADMIN",
    });
  });

  it("seeds default LibrarySetting with dailyFineRate=10 and holdExpiryDays=2 without overwriting existing settings", async () => {
    await bootstrapLibraryFoundation(mockDb, undefined);

    expect(mockSettingUpsert).toHaveBeenCalledWith({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        dailyFineRate: 10,
        holdExpiryDays: 2,
      },
    });
    expect(mockUserUpsert).not.toHaveBeenCalled();
  });

  it("bootstraps SUPER_ADMIN when INITIAL_SUPER_ADMIN_CLERK_ID is provided", async () => {
    await bootstrapLibraryFoundation(mockDb, "  user_sa_123  ");

    expect(mockUserUpsert).toHaveBeenCalledWith({
      where: { clerkUserId: "user_sa_123" },
      update: { role: "SUPER_ADMIN" },
      create: {
        clerkUserId: "user_sa_123",
        role: "SUPER_ADMIN",
      },
    });
  });
});
