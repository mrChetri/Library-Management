"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireUserProfile } from "@/shared/auth/guards";
import {
  membershipApplicationSchema,
  type MembershipApplicationInput,
} from "../schemas/memberSchema";
import { submitMembershipApplication } from "../services/memberService";

export type MemberActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function submitMembershipApplicationAction(
  input: MembershipApplicationInput
): Promise<MemberActionResult> {
  try {
    const profile = await requireUserProfile();
    const parsed = membershipApplicationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid application data",
      };
    }

    const updated = await submitMembershipApplication(profile, parsed.data);
    revalidatePath("/member");
    revalidatePath("/member/profile");
    revalidatePath("/admin/applications");
    return { ok: true, data: updated };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: error.message };
    }
    if (error instanceof Error) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Unexpected error" };
  }
}
