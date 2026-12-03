"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { AuthError, requireStaff } from "@/shared/auth/guards";
import {
  approveMembershipSchema,
  reactivateMemberSchema,
  rejectMembershipSchema,
  suspendMemberSchema,
  type ApproveMembershipInput,
  type ReactivateMemberInput,
  type RejectMembershipInput,
  type SuspendMemberInput,
} from "../schemas/memberSchema";
import {
  approveMembershipApplication,
  reactivateMember,
  rejectMembershipApplication,
  suspendMember,
} from "../services/memberService";
import type { MemberActionResult } from "./memberActions";

function toStaffActionError(error: unknown): string {
  if (error instanceof AuthError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected error";
}

function revalidateMembershipPaths() {
  revalidatePath("/admin/applications");
  revalidatePath("/admin/members");
  revalidatePath("/member");
  revalidatePath("/member/profile");
}

async function runStaffAction<TInput, TResult>(
  schema: z.ZodType<TInput>,
  input: TInput,
  fallbackError: string,
  handler: (validated: TInput) => Promise<TResult>
): Promise<MemberActionResult<TResult>> {
  try {
    await requireStaff();
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? fallbackError,
      };
    }

    const data = await handler(parsed.data);
    revalidateMembershipPaths();
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: toStaffActionError(error) };
  }
}

export async function approveMembershipApplicationAction(
  input: ApproveMembershipInput
): Promise<MemberActionResult> {
  return runStaffAction(
    approveMembershipSchema,
    input,
    "Invalid member ID",
    (data) => approveMembershipApplication(data.memberId)
  );
}

export async function rejectMembershipApplicationAction(
  input: RejectMembershipInput
): Promise<MemberActionResult> {
  return runStaffAction(
    rejectMembershipSchema,
    input,
    "Rejection reason is required",
    (data) => rejectMembershipApplication(data.memberId, data.reason)
  );
}

export async function suspendMemberAction(
  input: SuspendMemberInput
): Promise<MemberActionResult> {
  return runStaffAction(
    suspendMemberSchema,
    input,
    "Suspension reason is required",
    (data) => suspendMember(data.memberId, data.reason)
  );
}

export async function reactivateMemberAction(
  input: ReactivateMemberInput
): Promise<MemberActionResult> {
  return runStaffAction(
    reactivateMemberSchema,
    input,
    "Invalid member ID",
    (data) => reactivateMember(data.memberId)
  );
}
