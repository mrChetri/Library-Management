"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireSuperAdmin } from "@/shared/auth/guards";
import {
  updateLibrarySettingsSchema,
  type UpdateLibrarySettingsInput,
} from "../schemas/settingsSchema";
import { updateLibrarySettings } from "../services/settingsService";

export type SettingsActionResult<T = unknown> =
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

export async function updateLibrarySettingsAction(
  input: UpdateLibrarySettingsInput
): Promise<SettingsActionResult> {
  try {
    const actor = await requireSuperAdmin();
    const parsed = updateLibrarySettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid library settings",
      };
    }

    const updated = await updateLibrarySettings({
      actorId: actor.id,
      dailyFineRate: parsed.data.dailyFineRate,
      holdExpiryDays: parsed.data.holdExpiryDays,
    });

    revalidatePath("/admin/settings");
    revalidatePath("/admin/audit");
    return { ok: true, data: updated };
  } catch (error) {
    return { ok: false, error: toErrorMessage(error) };
  }
}
