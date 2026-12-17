import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Select a valid option.");
const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Enter a valid time.");

const availabilitySchema = z
  .array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      startTime: timeSchema,
      endTime: timeSchema,
      isAvailable: z.literal(true),
    }),
  )
  .min(1, "Select at least one available day.")
  .max(7)
  .superRefine((days, context) => {
    const seenDays = new Set<number>();
    days.forEach((day, index) => {
      if (seenDays.has(day.dayOfWeek)) {
        context.addIssue({
          code: "custom",
          message: "Each day can only be selected once.",
          path: [index, "dayOfWeek"],
        });
      }
      seenDays.add(day.dayOfWeek);

      if (day.startTime >= day.endTime) {
        context.addIssue({
          code: "custom",
          message: "End time must be later than start time.",
          path: [index, "endTime"],
        });
      }
    });
  });

export const providerProfileSchema = z.object({
  categoryId: objectIdSchema,
  skills: z.array(z.string().trim().min(1).max(60)).max(20),
  bio: z.string().trim().min(20, "Bio must be at least 20 characters.").max(2000),
  experienceYears: z.number().int().min(0).max(70),
  price: z.number().finite().min(0).max(10_000_000),
  cities: z
    .array(objectIdSchema)
    .min(1, "Select at least one service city.")
    .max(20)
    .refine((cities) => new Set(cities).size === cities.length, "Remove duplicate cities."),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([
      z.number().min(60).max(78),
      z.number().min(23).max(37),
    ]),
  }),
  gallery: z.array(z.url()).max(8),
  availability: availabilitySchema,
});

export const providerProfileFormSchema = z
  .object({
    categoryId: objectIdSchema,
    skillsText: z.string().max(1200),
    bio: z.string().trim().min(20, "Bio must be at least 20 characters.").max(2000),
    experienceYears: z.number().int().min(0).max(70),
    price: z.number().finite().min(0).max(10_000_000),
    cities: z.array(objectIdSchema).min(1, "Select at least one service city.").max(20),
    longitude: z.number().min(60).max(78),
    latitude: z.number().min(23).max(37),
    gallery: z.array(z.url()).max(8),
    availabilityDays: z.array(z.string().regex(/^[0-6]$/)).min(1).max(7),
    startTime: timeSchema,
    endTime: timeSchema,
  })
  .refine((values) => values.startTime < values.endTime, {
    path: ["endTime"],
    message: "End time must be later than start time.",
  });

export type ProviderProfileInput = z.infer<typeof providerProfileSchema>;
export type ProviderProfileFormValues = z.infer<typeof providerProfileFormSchema>;
