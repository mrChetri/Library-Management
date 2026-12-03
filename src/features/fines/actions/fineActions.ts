"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import {
  AuthError,
  requireStaff,
  requireSuperAdmin,
} from "@/shared/auth/guards";
import {
  recordFinePaymentSchema,
  waiveFineSchema,
  type RecordFinePaymentInput,
  type WaiveFineInput,
} from "../schemas/fineSchema";
import { recordFinePayment, waiveFine } from "../services/fineService";

export type FineActionResult<T = unknown> =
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

function revalidateFinePaths() {
  revalidatePath("/member");
  revalidatePath("/member/fines");
  revalidatePath("/member/loans");
  revalidatePath("/admin");
  revalidatePath("/admin/fines");
  revalidatePath("/admin/loans");
  revalidatePath("/admin/audit");
}

export async function recordFinePaymentAction(
  input: RecordFinePaymentInput
): Promise<FineActionResult> {
  try {
    const staff = await requireStaff();
    const parsed = parseInput(
      recordFinePaymentSchema,
      input,
      "Invalid fine payment details"
    );
    if (!parsed.ok) return parsed;

    const result = await recordFinePayment(parsed.data, staff.id);
    revalidateFinePaths();
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}

export async function waiveFineAction(
  input: WaiveFineInput
): Promise<FineActionResult> {
  try {
    const superAdmin = await requireSuperAdmin();
    const parsed = parseInput(waiveFineSchema, input, "Invalid waive details");
    if (!parsed.ok) return parsed;

    const result = await waiveFine(parsed.data, superAdmin.id);
    revalidateFinePaths();
    return { ok: true, data: result };
  } catch (error) {
    return { ok: false, error: toActionError(error) };
  }
}
