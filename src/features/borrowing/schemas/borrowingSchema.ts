import { z } from "zod";

export const submitBorrowRequestSchema = z.object({
  bookId: z.string().trim().min(1, "Book ID is required"),
});

export const approveBorrowRequestSchema = z.object({
  requestId: z.string().trim().min(1, "Request ID is required"),
});

export const rejectBorrowRequestSchema = z.object({
  requestId: z.string().trim().min(1, "Request ID is required"),
  reason: z
    .string()
    .trim()
    .min(3, "Rejection reason must be at least 3 characters")
    .max(500, "Rejection reason must be 500 characters or fewer"),
});

export const cancelBorrowRequestSchema = z.object({
  requestId: z.string().trim().min(1, "Request ID is required"),
});

export type SubmitBorrowRequestInput = z.infer<
  typeof submitBorrowRequestSchema
>;
export type ApproveBorrowRequestInput = z.infer<
  typeof approveBorrowRequestSchema
>;
export type RejectBorrowRequestInput = z.infer<
  typeof rejectBorrowRequestSchema
>;
export type CancelBorrowRequestInput = z.infer<
  typeof cancelBorrowRequestSchema
>;
