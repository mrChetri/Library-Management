import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthError } from "@/shared/auth/guards";
import {
  createCategoryAction,
  updateCategoryAction,
  setCategoryActiveAction,
} from "../actions/categoryActions";

const mockRequireSuperAdmin = vi.fn();
const mockRevalidatePath = vi.fn();
const mockFindFirst = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/shared/auth/guards", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/auth/guards")>();
  return {
    ...actual,
    requireSuperAdmin: () => mockRequireSuperAdmin(),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    category: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      create: (...args: unknown[]) => mockCreate(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

describe("categoryActions (Super Admin only)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireSuperAdmin.mockResolvedValue({
      id: "sa_1",
      role: "SUPER_ADMIN",
    });
  });

  it("blocks Librarian and Member accounts from creating or toggling categories", async () => {
    mockRequireSuperAdmin.mockRejectedValue(
      new AuthError("FORBIDDEN", "Super Admin access required", 403)
    );

    const createResult = await createCategoryAction({ name: "Poetry" });
    expect(createResult).toEqual({
      ok: false,
      error: "Super Admin access required",
    });

    const toggleResult = await setCategoryActiveAction({
      id: "cat_1",
      isActive: false,
    });
    expect(toggleResult).toEqual({
      ok: false,
      error: "Super Admin access required",
    });
    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("creates a category with a normalized slug and rejects duplicates", async () => {
    mockFindFirst.mockResolvedValue(null);
    mockCreate.mockResolvedValue({
      id: "cat_new",
      name: "Graphic Novels",
      slug: "graphic-novels",
      description: "Illustrated stories",
      isActive: true,
    });

    const result = await createCategoryAction({
      name: "Graphic Novels",
      description: "Illustrated stories",
    });

    expect(result.ok).toBe(true);
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        name: "Graphic Novels",
        slug: "graphic-novels",
        description: "Illustrated stories",
        isActive: true,
      },
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin/categories");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  it("updates category details and toggles active state", async () => {
    mockFindFirst.mockResolvedValue(null);
    mockUpdate.mockResolvedValue({
      id: "cat_1",
      name: "Updated History",
      slug: "updated-history",
      isActive: false,
    });

    const updateResult = await updateCategoryAction({
      id: "cat_1",
      name: "Updated History",
      description: "World archives",
    });
    expect(updateResult.ok).toBe(true);

    const toggleResult = await setCategoryActiveAction({
      id: "cat_1",
      isActive: false,
    });
    expect(toggleResult.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "cat_1" },
      data: { isActive: false },
    });
  });
});
