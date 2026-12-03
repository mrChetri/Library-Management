"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";
import {
  updateStaffRoleSchema,
  type UpdateStaffRoleInput,
} from "../schemas/staffRoleSchema";
import { updateStaffRole } from "../services/staffRoleService";

export type StaffRoleActionResult<T = unknown> =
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

export async function updateStaffRoleAction(
  input: UpdateStaffRoleInput
): Promise<StaffRoleActionResult> {
  try {
    const actor = await requireSuperAdmin();
    const parsed = updateStaffRoleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid role update",
      };
    }

    const updated = await updateStaffRole({
      actorId: actor.id,
      targetUserId: parsed.data.targetUserId,
      nextRole: parsed.data.role,
    });

    revalidatePath("/admin/staff");
    revalidatePath("/admin/audit");
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}
