import { z } from "zod";

export const PAYMENT_METHOD_VALUES = ["CASH", "UPI_OFFLINE", "OTHER"] as const;

export const recordFinePaymentSchema = z.object({
  fineId: z.string().trim().min(1, "Fine ID is required"),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES, {
    message: "Select a valid offline payment method",
  }),
  reference: z
    .string()
    .trim()
    .max(100, "Reference must be 100 characters or fewer")
    .optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be 300 characters or fewer")
    .optional(),
});

export type RecordFinePaymentInput = z.infer<typeof recordFinePaymentSchema>;

export const waiveFineSchema = z.object({
  fineId: z.string().trim().min(1, "Fine ID is required"),
  waiveReason: z
    .string()
    .trim()
    .min(3, "Waive reason must be at least 3 characters")
    .max(300, "Waive reason must be 300 characters or fewer"),
});

export type WaiveFineInput = z.infer<typeof waiveFineSchema>;
