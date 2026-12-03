import { z } from "zod";

export const membershipApplicationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters"),
  phoneNumber: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 characters")
    .max(25, "Phone number must be at most 25 characters"),
  address: z
    .string()
    .trim()
    .min(5, "Address must be at least 5 characters")
    .max(300, "Address must be at most 300 characters"),
});

export const approveMembershipSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
});

export const rejectMembershipSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  reason: z
    .string()
    .trim()
    .min(3, "Rejection reason must be at least 3 characters")
    .max(300, "Rejection reason must be at most 300 characters"),
});

export const suspendMemberSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  reason: z
    .string()
    .trim()
    .min(3, "Suspension reason must be at least 3 characters")
    .max(300, "Suspension reason must be at most 300 characters"),
});

export const reactivateMemberSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
});

export type MembershipApplicationInput = z.infer<
  typeof membershipApplicationSchema
>;
export type ApproveMembershipInput = z.infer<typeof approveMembershipSchema>;
export type RejectMembershipInput = z.infer<typeof rejectMembershipSchema>;
export type SuspendMemberInput = z.infer<typeof suspendMemberSchema>;
export type ReactivateMemberInput = z.infer<typeof reactivateMemberSchema>;
