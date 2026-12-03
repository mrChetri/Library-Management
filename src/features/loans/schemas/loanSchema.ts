import { z } from "zod";

export const confirmHandoverSchema = z.object({
  borrowRequestId: z.string().trim().min(1, "Borrow request ID is required"),
});

export type ConfirmHandoverInput = z.infer<typeof confirmHandoverSchema>;

export const returnConditionSchema = z.enum(["NORMAL", "DAMAGED", "LOST"]);
export type ReturnCondition = z.infer<typeof returnConditionSchema>;

export const confirmReturnSchema = z
  .object({
    loanId: z.string().trim().min(1, "Loan ID is required"),
    condition: returnConditionSchema,
    manualFineAmount: z
      .number()
      .int("Fine amount must be a whole number of rupees")
      .min(0, "Fine amount cannot be negative")
      .optional(),
    manualFineReason: z
      .string()
      .trim()
      .max(500, "Fine reason must be 500 characters or fewer")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.manualFineAmount ?? 0) > 0 && !data.manualFineReason?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["manualFineReason"],
        message: "A reason is required when assessing a manual fine.",
      });
    }
  });

export type ConfirmReturnInput = z.infer<typeof confirmReturnSchema>;
