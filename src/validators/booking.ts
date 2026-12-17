import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Choose a valid provider.");

export const bookingStatusSchema = z.enum([
  "pending",
  "accepted",
  "completed",
  "rejected",
  "cancelled",
]);

export const createBookingSchema = z.object({
  providerId: objectIdSchema,
  scheduledAt: z.iso.datetime({ offset: true }),
  serviceAddress: z
    .string()
    .trim()
    .min(5, "Enter a complete service address.")
    .max(500, "Address must be 500 characters or fewer."),
  message: z.string().trim().max(2000, "Message must be 2000 characters or fewer."),
});

export const bookingFormSchema = z.object({
  scheduledAt: z.string().min(1, "Choose a date and time."),
  serviceAddress: z
    .string()
    .trim()
    .min(5, "Enter a complete service address.")
    .max(500, "Address must be 500 characters or fewer."),
  message: z.string().trim().max(2000, "Message must be 2000 characters or fewer."),
});

export const updateBookingStatusSchema = z.object({
  status: bookingStatusSchema,
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type BookingStatus = z.infer<typeof bookingStatusSchema>;
export type BookingFormValues = z.infer<typeof bookingFormSchema>;
