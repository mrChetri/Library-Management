import { z } from "zod";

export const updateLibrarySettingsSchema = z.object({
  dailyFineRate: z.coerce
    .number()
    .int("Daily fine rate must be a whole rupee amount")
    .min(0, "Daily fine rate must be 0 or greater"),
  holdExpiryDays: z.coerce
    .number()
    .int("Hold expiry days must be a whole number")
    .min(1, "Hold expiry days must be at least 1"),
});

export type UpdateLibrarySettingsInput = z.infer<
  typeof updateLibrarySettingsSchema
>;
