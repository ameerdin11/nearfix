import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Choose a valid booking.");

export const createReviewSchema = z.object({
  bookingId: objectIdSchema,
  rating: z.number().int().min(1, "Choose a rating from 1 to 5.").max(5),
  comment: z
    .string()
    .trim()
    .max(2000, "Review must be 2000 characters or fewer.")
    .optional()
    .default(""),
});

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, "Choose a rating from 1 to 5.").max(5),
  comment: z
    .string()
    .trim()
    .max(2000, "Review must be 2000 characters or fewer."),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;
