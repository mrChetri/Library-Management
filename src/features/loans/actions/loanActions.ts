"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import {
  confirmHandoverSchema,
  confirmReturnSchema,
  type ConfirmHandoverInput,
  type ConfirmReturnInput,
} from "../schemas/loanSchema";
import {
  confirmPhysicalHandover,
  confirmPhysicalReturn,
} from "../services/loanService";

export type LoanActionResult<T = unknown> =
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

function revalidateLoanPaths() {
  revalidatePath("/member");
  revalidatePath("/member/loans");
  revalidatePath("/member/requests");
  revalidatePath("/member/fines");
  revalidatePath("/admin");
  revalidatePath("/admin/loans");
  revalidatePath("/admin/requests");
  revalidatePath("/admin/fines");
  revalidatePath("/catalogue");
}

export async function confirmHandoverAction(
  input: ConfirmHandoverInput
): Promise<LoanActionResult> {
  try {
    const staff = await requireStaff();
    const parsed = parseInput(
      confirmHandoverSchema,
      input,
      "Invalid borrow request ID"
    );
    if (!parsed.ok) return parsed;

    const loan = await confirmPhysicalHandover(
      parsed.data.borrowRequestId,
      staff.id
    );
    revalidateLoanPaths();
    return { ok: true, data: loan };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

export async function confirmReturnAction(
  input: ConfirmReturnInput
): Promise<LoanActionResult> {
  try {
    const staff = await requireStaff();
    const parsed = parseInput(
      confirmReturnSchema,
      input,
      "Invalid return details"
    );
    if (!parsed.ok) return parsed;

    const result = await confirmPhysicalReturn(parsed.data, staff.id);
    revalidateLoanPaths();
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}
