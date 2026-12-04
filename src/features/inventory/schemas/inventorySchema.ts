import { z } from "zod";

const optionalTrimmedString = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .or(z.literal(""));

export const createBookSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must be at most 200 characters"),
  author: z
    .string()
    .trim()
    .min(1, "Author is required")
    .max(160, "Author must be at most 160 characters"),
  language: optionalTrimmedString(80, "Language"),  
  isbn: optionalTrimmedString(32, "ISBN"),
  publisher: optionalTrimmedString(160, "Publisher"),
  publicationYear: z
    .union([
      z.number().int().min(1000, "Invalid year").max(2100, "Invalid year"),
      z.null(),
    ])
    .optional(),
  description: optionalTrimmedString(2000, "Description"),
  shelfLocation: z
    .string()
    .trim()
    .min(1, "Shelf location is required")
    .max(80, "Shelf location must be at most 80 characters"),
  coverImageUrl: z
    .string()
    .trim()
    .url("Cover image must be a valid URL")
    .max(500, "Cover image URL is too long")
    .optional()
    .or(z.literal("")),
  categoryIds: z.array(z.string().min(1)).default([]),
});

export const updateBookSchema = createBookSchema.extend({
  id: z.string().min(1, "Book ID is required"),
});

export const archiveBookSchema = z.object({
  id: z.string().min(1, "Book ID is required"),
});

export const addBookCopySchema = z.object({
  bookId: z.string().min(1, "Book ID is required"),
  barcode: optionalTrimmedString(80, "Barcode"),
  conditionNotes: optionalTrimmedString(500, "Condition notes"),
});

export const MANAGEABLE_COPY_STATUSES = [
  "AVAILABLE",
  "MAINTENANCE",
  "LOST",
  "WITHDRAWN",
] as const;

export const transitionCopyStatusSchema = z.object({
  copyId: z.string().min(1, "Copy ID is required"),
  status: z.enum(MANAGEABLE_COPY_STATUSES),
  conditionNotes: optionalTrimmedString(500, "Condition notes"),
});

export type CreateBookInput = z.input<typeof createBookSchema>;
export type UpdateBookInput = z.input<typeof updateBookSchema>;
export type ArchiveBookInput = z.infer<typeof archiveBookSchema>;
export type AddBookCopyInput = z.input<typeof addBookCopySchema>;
export type TransitionCopyStatusInput = z.input<
  typeof transitionCopyStatusSchema
>;
