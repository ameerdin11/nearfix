import { z } from "zod";

const objectIdParam = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().regex(/^[a-f\d]{24}$/i, "Choose a valid filter option.").optional(),
);

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

export const providerSearchSchema = z
  .object({
    categoryId: objectIdParam,
    cityId: objectIdParam,
    minRating: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(0).max(5).optional(),
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(0).max(10_000_000).optional(),
    ),
    latitude: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(-90).max(90).optional(),
    ),
    longitude: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(-180).max(180).optional(),
    ),
    radiusKm: z.coerce.number().int().min(1).max(100).default(25),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(24).default(12),
    sort: z
      .enum(["distance", "rating", "price_asc", "price_desc", "newest"])
      .optional(),
  })
  .superRefine((query, context) => {
    if ((query.latitude === undefined) !== (query.longitude === undefined)) {
      context.addIssue({
        code: "custom",
        message: "Latitude and longitude must be provided together.",
        path: ["latitude"],
      });
    }

    if (query.sort === "distance" && query.latitude === undefined) {
      context.addIssue({
        code: "custom",
        message: "Distance sorting requires a location.",
        path: ["sort"],
      });
    }
  })
  .transform((query) => ({
    ...query,
    sort: query.sort ?? (query.latitude === undefined ? "rating" : "distance"),
  }));

export type ProviderSearchQuery = z.infer<typeof providerSearchSchema>;
