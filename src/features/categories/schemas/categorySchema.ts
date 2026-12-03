import { z } from "zod";

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(60, "Category name must be at most 60 characters"),
  description: z
    .string()
    .trim()
    .max(240, "Description must be at most 240 characters")
    .optional(),
});

export const updateCategorySchema = createCategorySchema.extend({
  id: z.string().min(1, "Category ID is required"),
});

export const setCategoryActiveSchema = z.object({
  id: z.string().min(1, "Category ID is required"),
  isActive: z.boolean(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type SetCategoryActiveInput = z.infer<typeof setCategoryActiveSchema>;
