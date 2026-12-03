"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import {
  AuthError,
  requireStaff,
  requireUserProfile,
} from "@/shared/auth/guards";
import {
  approveBorrowRequestSchema,
  cancelBorrowRequestSchema,
  rejectBorrowRequestSchema,
  submitBorrowRequestSchema,
  type ApproveBorrowRequestInput,
  type CancelBorrowRequestInput,
  type RejectBorrowRequestInput,
  type SubmitBorrowRequestInput,
} from "../schemas/borrowingSchema";
import {
  approveBorrowRequest,
  cancelBorrowRequest,
  rejectBorrowRequest,
  submitBorrowRequest,
} from "../services/borrowingService";

export type BorrowingActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function toActionError(error: unknown): string {
  if (error instanceof AuthError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error";
}

function revalidateBorrowingPaths(bookId?: string) {
  revalidatePath("/member");
  revalidatePath("/member/requests");
  revalidatePath("/admin");
  revalidatePath("/admin/requests");
  revalidatePath("/catalogue");
  if (bookId) {
    revalidatePath(`/books/${bookId}`);
  }
}

function parseInput<T>(
  schema: z.ZodType<T>,
  input: T,
  fallbackError: string
): { ok: true; data: T } | { ok: false; error: string } {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? fallbackError,
    };
  }
  return { ok: true, data: parsed.data };
}

export async function submitBorrowRequestAction(
  input: SubmitBorrowRequestInput
): Promise<BorrowingActionResult> {
  try {
    const profile = await requireUserProfile();
    const parsed = parseInput(
      submitBorrowRequestSchema,
      input,
      "Invalid book ID"
    );
    if (!parsed.ok) return parsed;

    const request = await submitBorrowRequest(profile.id, parsed.data.bookId);
    revalidateBorrowingPaths(parsed.data.bookId);
    return { ok: true, data: request };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

export async function cancelBorrowRequestAction(
  input: CancelBorrowRequestInput
): Promise<BorrowingActionResult> {
  try {
    const profile = await requireUserProfile();
    const parsed = parseInput(
      cancelBorrowRequestSchema,
      input,
      "Invalid request ID"
    );
    if (!parsed.ok) return parsed;

    const request = await cancelBorrowRequest(parsed.data.requestId, profile);
    revalidateBorrowingPaths(request.bookId);
    return { ok: true, data: request };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

export async function approveBorrowRequestAction(
  input: ApproveBorrowRequestInput
): Promise<BorrowingActionResult> {
  try {
    const staff = await requireStaff();
    const parsed = parseInput(
      approveBorrowRequestSchema,
      input,
      "Invalid request ID"
    );
    if (!parsed.ok) return parsed;

    const request = await approveBorrowRequest(parsed.data.requestId, staff.id);
    revalidateBorrowingPaths(request.bookId);
    return { ok: true, data: request };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

export async function rejectBorrowRequestAction(
  input: RejectBorrowRequestInput
): Promise<BorrowingActionResult> {
  try {
    const staff = await requireStaff();
    const parsed = parseInput(
      rejectBorrowRequestSchema,
      input,
      "Rejection reason is required"
    );
    if (!parsed.ok) return parsed;

    const request = await rejectBorrowRequest(
      parsed.data.requestId,
      staff.id,
      parsed.data.reason
    );
    revalidateBorrowingPaths(request.bookId);
    return { ok: true, data: request };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}
