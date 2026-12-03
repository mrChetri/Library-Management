"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";
import {
  createCategorySchema,
  setCategoryActiveSchema,
  updateCategorySchema,
  type CreateCategoryInput,
  type SetCategoryActiveInput,
  type UpdateCategoryInput,
} from "../schemas/categorySchema";
import {
  createCategory,
  setCategoryActive,
  updateCategory,
} from "../services/categoryService";

export type CategoryActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function toErrorMessage(error: unknown): string {
  if (error instanceof AuthError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error";
}

function revalidateCategoryPaths() {
  revalidatePath("/admin/categories");
  revalidatePath("/");
  revalidatePath("/catalogue");
}

export async function createCategoryAction(
  input: CreateCategoryInput
): Promise<CategoryActionResult> {
  try {
    await requireSuperAdmin();
    const parsed = createCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid category data",
      };
    }

    const created = await createCategory(parsed.data);
    revalidateCategoryPaths();
    return { ok: true, data: created };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function updateCategoryAction(
  input: UpdateCategoryInput
): Promise<CategoryActionResult> {
  try {
    await requireSuperAdmin();
    const parsed = updateCategorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid category data",
      };
    }

    const updated = await updateCategory(parsed.data);
    revalidateCategoryPaths();
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function setCategoryActiveAction(
  input: SetCategoryActiveInput
): Promise<CategoryActionResult> {
  try {
    await requireSuperAdmin();
    const parsed = setCategoryActiveSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid category update",
      };
    }

    const updated = await setCategoryActive(parsed.data);
    revalidateCategoryPaths();
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}
