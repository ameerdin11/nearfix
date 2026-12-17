import { z } from "zod";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Choose a valid record.");

export const providerVerificationSchema = z.object({
  isVerified: z.boolean(),
});

export const userStatusSchema = z.object({
  status: z.enum(["active", "banned"]),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens."),
  description: z.string().trim().max(500).default(""),
  isActive: z.boolean().default(true),
});

export const categoryUpdateSchema = categorySchema.partial();

export const citySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens."),
  province: z.string().trim().min(2).max(100),
  isActive: z.boolean().default(true),
});

export const cityUpdateSchema = citySchema.partial();

export const adminRecordIdSchema = z.object({
  id: objectIdSchema,
});
