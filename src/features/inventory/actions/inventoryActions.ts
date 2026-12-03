"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import {
  addBookCopySchema,
  archiveBookSchema,
  createBookSchema,
  transitionCopyStatusSchema,
  updateBookSchema,
  type AddBookCopyInput,
  type ArchiveBookInput,
  type CreateBookInput,
  type TransitionCopyStatusInput,
  type UpdateBookInput,
} from "../schemas/inventorySchema";
import {
  addBookCopy,
  archiveBook,
  createBook,
  transitionBookCopyStatus,
  updateBook,
} from "../services/inventoryService";

export type InventoryActionResult<T = unknown> =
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

function revalidateInventoryPaths(bookId?: string) {
  revalidatePath("/admin/books");
  revalidatePath("/");
  revalidatePath("/catalogue");
  if (bookId) {
    revalidatePath(`/books/${bookId}`);
  }
}

export async function createBookAction(
  input: CreateBookInput
): Promise<InventoryActionResult> {
  try {
    const actor = await requireStaff();
    const parsed = createBookSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid book data",
      };
    }

    const created = await createBook(parsed.data, actor.id);
    revalidateInventoryPaths(created.id);
    return { ok: true, data: created };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function updateBookAction(
  input: UpdateBookInput
): Promise<InventoryActionResult> {
  try {
    const actor = await requireStaff();
    const parsed = updateBookSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid book data",
      };
    }

    const updated = await updateBook(parsed.data, actor.id);
    revalidateInventoryPaths(updated.id);
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function archiveBookAction(
  input: ArchiveBookInput
): Promise<InventoryActionResult> {
  try {
    const actor = await requireStaff();
    const parsed = archiveBookSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid archive request",
      };
    }

    const archived = await archiveBook(parsed.data, actor.id);
    revalidateInventoryPaths(archived.id);
    return { ok: true, data: archived };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function addBookCopyAction(
  input: AddBookCopyInput
): Promise<InventoryActionResult> {
  try {
    const actor = await requireStaff();
    const parsed = addBookCopySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid copy data",
      };
    }

    const copy = await addBookCopy(parsed.data, actor.id);
    revalidateInventoryPaths(copy.bookId);
    return { ok: true, data: copy };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}

export async function transitionCopyStatusAction(
  input: TransitionCopyStatusInput
): Promise<InventoryActionResult> {
  try {
    const actor = await requireStaff();
    const parsed = transitionCopyStatusSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid copy status update",
      };
    }

    const updated = await transitionBookCopyStatus(parsed.data, actor.id);
    revalidateInventoryPaths(updated.bookId);
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}
