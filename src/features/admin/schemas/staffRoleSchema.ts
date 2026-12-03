import { z } from "zod";

export const updateStaffRoleSchema = z.object({
  targetUserId: z.string().trim().min(1, "Target user ID is required"),
  role: z.enum(["MEMBER", "LIBRARIAN"]),
});

export type UpdateStaffRoleInput = z.infer<typeof updateStaffRoleSchema>;
